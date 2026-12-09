import { z } from "zod";
import { readServerEnvironment } from "../env";
import { callApinex } from "./providers/apinex";
import { callGemini } from "./providers/gemini";
import { enforcePrivacyPolicy } from "./privacy";
import {
  assertModelAllowed,
  classifyTask,
  selectModelForTask,
} from "./registry";
import {
  AIError,
  type AITaskType,
  type OrchestratedResult,
  type ProviderId,
} from "./types";
import {
  checkRateLimit,
  isCircuitOpen,
  recordProviderFailure,
  recordProviderSuccess,
  recordUsage,
} from "./usage";

export interface RunStructuredTaskOptions<T> {
  taskHint?: string;
  systemInstruction: string;
  userPrompt: string;
  repairPromptBuilder?: (rawText: string, errMessage: string) => string;
  schema: z.ZodType<T>;
  postValidate?: (parsed: T) => T;
  consentGranted: boolean;
  allowThirdPartyGateway?: boolean;
  rateLimitBucket: string;
  maxOutputTokens?: number;
  timeoutMs?: number;
  redactionCount?: number;
}

function toProviderJsonSchema(
  schema: z.ZodType<unknown>,
): Record<string, unknown> {
  return JSON.parse(
    JSON.stringify(z.toJSONSchema(schema), (key, value) =>
      ["maxLength", "minLength", "maxItems", "$schema"].includes(key)
        ? undefined
        : value,
    ),
  ) as Record<string, unknown>;
}

function stripMarkdownFence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

async function invokeProvider(
  provider: ProviderId,
  model: string,
  systemInstruction: string,
  userPrompt: string,
  jsonSchema: Record<string, unknown>,
  maxOutputTokens: number,
  timeoutMs: number,
) {
  const env = readServerEnvironment();
  if (provider === "gemini") {
    return callGemini(env.GEMINI_API_KEY!, {
      model,
      systemInstruction,
      userPrompt,
      jsonSchema,
      maxOutputTokens,
      timeoutMs,
    });
  }
  return callApinex(env.APINEX_API_KEY!, env.APINEX_BASE_URL, {
    model,
    systemInstruction,
    userPrompt,
    maxOutputTokens,
    timeoutMs,
  });
}

function candidateProviders(
  primary: ProviderId,
  fallback: ProviderId | "none",
  allowThirdPartyGateway: boolean,
  apinexEnabled: boolean,
  hasGeminiKey: boolean,
  hasApinexKey: boolean,
): ProviderId[] {
  const list: ProviderId[] = [primary];
  if (
    fallback !== "none" &&
    fallback !== primary &&
    (fallback !== "apinex" ||
      (allowThirdPartyGateway && apinexEnabled && hasApinexKey)) &&
    (fallback !== "gemini" || hasGeminiKey)
  ) {
    list.push(fallback);
  }
  return list;
}

export async function runStructuredTask<T>(
  opts: RunStructuredTaskOptions<T>,
): Promise<OrchestratedResult<T>> {
  const env = readServerEnvironment();
  const taskType: AITaskType = classifyTask(opts.taskHint);
  const allowThirdPartyGateway = opts.allowThirdPartyGateway === true;

  const rate = checkRateLimit(opts.rateLimitBucket);
  if (!rate.allowed) {
    recordUsage({
      timestamp: new Date().toISOString(),
      provider: env.AI_PRIMARY_PROVIDER,
      model: env.GEMINI_MODEL,
      taskType,
      inputTokens: 0,
      outputTokens: 0,
      tokenSource: "estimated",
      latencyMs: 0,
      retries: 0,
      validationFailed: false,
      rateLimited: true,
      errorCode: "RATE_LIMITED",
    });
    throw new AIError(
      "RATE_LIMITED",
      `Analysis limit reached. Retry in ${rate.retryAfterSeconds}s.`,
      429,
      false,
      undefined,
      rate.retryAfterSeconds * 1000,
    );
  }

  const providers = candidateProviders(
    env.AI_PRIMARY_PROVIDER,
    env.AI_FALLBACK_PROVIDER,
    allowThirdPartyGateway,
    env.APINEX_ENABLED,
    Boolean(env.GEMINI_API_KEY),
    Boolean(env.APINEX_API_KEY),
  );

  const jsonSchema = toProviderJsonSchema(opts.schema);
  const deadline = Date.now() + (opts.timeoutMs ?? 50_000);
  let lastError: AIError | undefined;

  for (const provider of providers) {
    try {
      enforcePrivacyPolicy({
        provider,
        consentGranted: opts.consentGranted,
        allowThirdPartyGateway,
        apinexEnabled: env.APINEX_ENABLED,
        hasGeminiKey: Boolean(env.GEMINI_API_KEY),
        hasApinexKey: Boolean(env.APINEX_API_KEY),
      });

      if (isCircuitOpen(provider)) {
        throw new AIError(
          "CIRCUIT_OPEN",
          `${provider} is cooling down after repeated errors. Try again shortly.`,
          503,
          false,
          provider,
        );
      }

      const configuredModel =
        provider === "gemini" ? env.GEMINI_MODEL : env.APINEX_MODEL;
      const spec = selectModelForTask(
        provider,
        taskType,
        configuredModel,
        env.AI_ALLOW_PAID_MODELS,
      );
      assertModelAllowed(provider, spec.id, env.AI_ALLOW_PAID_MODELS);

      const maxOutputTokens = Math.min(
        opts.maxOutputTokens ?? 6000,
        spec.maxOutputTokens,
      );
      const invoke = (prompt: string) =>
        invokeProvider(
          provider,
          spec.id,
          opts.systemInstruction,
          prompt,
          jsonSchema,
          maxOutputTokens,
          Math.max(1, deadline - Date.now()),
        );

      let retries = 0;
      let raw;
      while (true) {
        try {
          raw = await invoke(opts.userPrompt);
          break;
        } catch (err) {
          const delay = err instanceof AIError ? (err.retryAfterMs ?? 400) : 0;
          if (
            err instanceof AIError &&
            err.retryable &&
            retries === 0 &&
            delay <= 2_000 &&
            Date.now() + delay + 1_000 < deadline
          ) {
            retries++;
            await new Promise((resolve) => setTimeout(resolve, delay));
            continue;
          }
          throw err;
        }
      }

      const validateRaw = (text: string): T => {
        const parsedJson = JSON.parse(stripMarkdownFence(text));
        const validated = opts.schema.parse(parsedJson);
        return opts.postValidate ? opts.postValidate(validated) : validated;
      };

      try {
        const data = validateRaw(raw.text);
        recordProviderSuccess(provider);
        recordUsage({
          timestamp: new Date().toISOString(),
          provider,
          model: spec.id,
          taskType,
          inputTokens: raw.usage.inputTokens,
          outputTokens: raw.usage.outputTokens,
          tokenSource: raw.usage.source,
          latencyMs: raw.latencyMs,
          retries,
          validationFailed: false,
          rateLimited: false,
        });
        return {
          data,
          provider,
          model: spec.id,
          taskType,
          usage: raw.usage,
          latencyMs: raw.latencyMs,
          repaired: false,
          redactionCount: opts.redactionCount ?? 0,
        };
      } catch (validationErr) {
        if (
          opts.repairPromptBuilder &&
          retries === 0 &&
          Date.now() + 1_000 < deadline
        ) {
          const repairPrompt = opts.repairPromptBuilder(
            raw.text,
            validationErr instanceof Error
              ? validationErr.message
              : "Invalid structure or quote mismatch",
          );
          const repairedRaw = await invoke(repairPrompt);
          try {
            const repairedData = validateRaw(repairedRaw.text);
            recordProviderSuccess(provider);
            recordUsage({
              timestamp: new Date().toISOString(),
              provider,
              model: spec.id,
              taskType,
              inputTokens:
                raw.usage.inputTokens + repairedRaw.usage.inputTokens,
              outputTokens:
                raw.usage.outputTokens + repairedRaw.usage.outputTokens,
              tokenSource: repairedRaw.usage.source,
              latencyMs: raw.latencyMs + repairedRaw.latencyMs,
              retries: retries + 1,
              validationFailed: false,
              rateLimited: false,
            });
            return {
              data: repairedData,
              provider,
              model: spec.id,
              taskType,
              usage: {
                inputTokens:
                  raw.usage.inputTokens + repairedRaw.usage.inputTokens,
                outputTokens:
                  raw.usage.outputTokens + repairedRaw.usage.outputTokens,
                totalTokens:
                  raw.usage.totalTokens + repairedRaw.usage.totalTokens,
                source: repairedRaw.usage.source,
              },
              latencyMs: raw.latencyMs + repairedRaw.latencyMs,
              repaired: true,
              redactionCount: opts.redactionCount ?? 0,
            };
          } catch {
            // Fall through to record validation failure below.
          }
        }

        recordUsage({
          timestamp: new Date().toISOString(),
          provider,
          model: spec.id,
          taskType,
          inputTokens: raw.usage.inputTokens,
          outputTokens: raw.usage.outputTokens,
          tokenSource: raw.usage.source,
          latencyMs: raw.latencyMs,
          retries,
          validationFailed: true,
          rateLimited: false,
          errorCode: "VALIDATION_FAILED",
        });
        throw new AIError(
          "VALIDATION_FAILED",
          "Model output failed schema or exact-evidence validation. No changes saved.",
          502,
          false,
          provider,
        );
      }
    } catch (err) {
      const aiErr =
        err instanceof AIError
          ? err
          : new AIError(
              "PROVIDER_ERROR",
              "AI provider failed unexpectedly. No changes saved.",
              502,
              false,
              provider,
            );
      if (aiErr.code === "PROVIDER_ERROR" || aiErr.code === "TIMEOUT") {
        recordProviderFailure(provider);
      }
      if (aiErr.code !== "VALIDATION_FAILED") {
        recordUsage({
          timestamp: new Date().toISOString(),
          provider,
          model: provider === "gemini" ? env.GEMINI_MODEL : env.APINEX_MODEL,
          taskType,
          inputTokens: 0,
          outputTokens: 0,
          tokenSource: "estimated",
          latencyMs: 0,
          retries: 0,
          validationFailed: false,
          rateLimited: aiErr.code === "QUOTA_EXHAUSTED",
          errorCode: aiErr.code,
        });
      }
      lastError = aiErr;
    }
  }

  throw (
    lastError ??
    new AIError(
      "UNCONFIGURED",
      "No authorized AI provider is configured.",
      503,
      false,
    )
  );
}
