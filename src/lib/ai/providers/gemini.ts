import {
  AIError,
  type ProviderCallRequest,
  type ProviderRawResult,
} from "../types";
import { estimateTokens } from "../usage";

const quotaCooldowns = new Map<string, { until: number; error: AIError }>();
const manual = "You can keep editing the brief manually.";

function retryDelay(value: string | null): number {
  if (!value) return 0;
  const seconds = /^(\d+(?:\.\d+)?)(?:s)?$/.exec(value);
  return (
    Math.max(
      0,
      Math.min(
        86_400_000,
        seconds ? Number(seconds[1]) * 1000 : Date.parse(value) - Date.now(),
      ),
    ) || 0
  );
}

export async function geminiResponseError(res: Response): Promise<AIError> {
  if (res.status === 429 || res.status === 503) {
    const body = await res.json().catch(() => null);
    const details: unknown[] = Array.isArray(body?.error?.details)
      ? body.error.details
      : [];
    const quotaIds = details
      .flatMap((detail) => {
        const entry = detail as {
          "@type"?: string;
          violations?: unknown[];
        } | null;
        if (
          entry?.["@type"] !== "type.googleapis.com/google.rpc.QuotaFailure" ||
          !Array.isArray(entry.violations)
        )
          return [];
        return entry.violations.map((violation) => {
          const value = violation as {
            quotaId?: string;
            quotaMetric?: string;
          } | null;
          return [value?.quotaId, value?.quotaMetric].join(" ");
        });
      })
      .join(" ");
    const delay = Math.max(
      retryDelay(res.headers.get("retry-after")),
      ...details.map((detail) => {
        const entry = detail as {
          "@type"?: string;
          retryDelay?: unknown;
        } | null;
        return entry?.["@type"] ===
          "type.googleapis.com/google.rpc.RetryInfo" &&
          typeof entry.retryDelay === "string"
          ? retryDelay(entry.retryDelay)
          : 0;
      }),
    );
    if (res.status === 503) {
      return new AIError(
        "PROVIDER_ERROR",
        `Gemini is temporarily busy. ${manual}`,
        503,
        true,
        "gemini",
        delay || undefined,
      );
    }
    const daily = /per.?day|daily/i.test(quotaIds);
    const tokens = /tokens/i.test(quotaIds);
    const requests = /per.?minute/i.test(quotaIds);
    const message = daily
      ? "Gemini’s free daily request limit has been reached. It resets at midnight Pacific time."
      : tokens
        ? "Gemini’s token limit has been reached. Wait a moment or try a shorter request."
        : requests
          ? "Gemini is receiving too many requests this minute. Try again shortly."
          : "Gemini is temporarily limiting requests. Try again later.";
    return new AIError(
      "QUOTA_EXHAUSTED",
      `${message} ${manual}`,
      429,
      !daily && delay > 0,
      "gemini",
      delay || (daily ? 60_000 : 15_000),
    );
  }
  if ([400, 401, 403, 404].includes(res.status)) {
    return new AIError(
      "PROVIDER_ERROR",
      `Gemini could not use the current configuration. ${manual}`,
      502,
      false,
      "gemini",
    );
  }
  return new AIError(
    "PROVIDER_ERROR",
    `Gemini is temporarily unavailable. ${manual}`,
    502,
    res.status >= 500,
    "gemini",
  );
}

export async function callGemini(
  apiKey: string,
  req: ProviderCallRequest,
): Promise<ProviderRawResult> {
  const modelId = req.model.replace(/^models\//, "");
  const started = Date.now();
  const cooldown = quotaCooldowns.get(modelId);
  if (cooldown && cooldown.until > started) {
    throw new AIError(
      cooldown.error.code,
      cooldown.error.message,
      429,
      false,
      "gemini",
      cooldown.until - started,
    );
  }
  quotaCooldowns.delete(modelId);
  const body: Record<string, unknown> = {
    systemInstruction: {
      parts: [{ text: req.systemInstruction }],
    },
    contents: [
      {
        parts: [{ text: req.userPrompt }],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      ...(req.jsonSchema ? { responseJsonSchema: req.jsonSchema } : {}),
      maxOutputTokens: req.maxOutputTokens,
      ...(req.temperature !== undefined
        ? { temperature: req.temperature }
        : {}),
    },
  };

  let res: Response;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`,
      {
        method: "POST",
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(req.timeoutMs),
        cache: "no-store",
        body: JSON.stringify(body),
      },
    );
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    throw new AIError(
      isTimeout ? "TIMEOUT" : "PROVIDER_ERROR",
      isTimeout
        ? "Gemini request timed out. No changes saved."
        : "Gemini connection failed. No changes saved.",
      isTimeout ? 504 : 502,
      false,
      "gemini",
    );
  }

  const latencyMs = Date.now() - started;

  if (!res.ok) {
    const error = await geminiResponseError(res);
    if (error.code === "QUOTA_EXHAUSTED" && error.retryAfterMs) {
      quotaCooldowns.set(modelId, {
        until: Date.now() + error.retryAfterMs,
        error,
      });
    }
    throw error;
  }

  const payload = (await res.json()) as {
    candidates?: Array<{
      finishReason?: string;
      content?: { parts?: Array<{ text?: string }> };
    }>;
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      totalTokenCount?: number;
    };
  };

  const candidate = payload.candidates?.[0];
  const text = candidate?.content?.parts?.[0]?.text;
  if (candidate?.finishReason !== "STOP" || !text) {
    throw new AIError(
      "VALIDATION_FAILED",
      "Gemini returned an incomplete response. No changes saved.",
      502,
      false,
      "gemini",
    );
  }

  const meta = payload.usageMetadata;
  const hasProviderUsage =
    typeof meta?.promptTokenCount === "number" &&
    typeof meta?.candidatesTokenCount === "number";

  const inputTokens = hasProviderUsage
    ? meta!.promptTokenCount!
    : estimateTokens(req.systemInstruction + req.userPrompt);
  const outputTokens = hasProviderUsage
    ? meta!.candidatesTokenCount!
    : estimateTokens(text);

  return {
    text,
    latencyMs,
    usage: {
      inputTokens,
      outputTokens,
      totalTokens: meta?.totalTokenCount ?? inputTokens + outputTokens,
      source: hasProviderUsage ? "provider" : "estimated",
    },
  };
}
