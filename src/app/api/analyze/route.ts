import { readBoundedBody } from "../../../lib/ai/request";
import { redactSensitive } from "../../../lib/ai/privacy";
import { buildBoundedContext } from "../../../lib/ai/context";
import { runStructuredTask } from "../../../lib/ai/orchestrator";
import {
  systemPromptForDiscovery,
  systemPromptForRepair,
} from "../../../lib/ai/prompts";
import { AIError } from "../../../lib/ai/types";
import { analysis, context, grounded } from "../../../lib/intelligence";

export async function POST(req: Request) {
  const out = (
    value: unknown,
    status = 200,
    extraHeaders: Record<string, string> = {},
  ) =>
    Response.json(value, {
      status,
      headers: { "Cache-Control": "no-store", ...extraHeaders },
    });

  const expectedOrigin = process.env.APP_ORIGIN || new URL(req.url).origin;
  const contentType = req.headers.get("content-type")?.split(";")[0]?.trim();
  if (
    req.headers.get("origin") !== expectedOrigin ||
    contentType !== "application/json"
  ) {
    return out({ error: "Request denied." }, 403);
  }

  let input;
  try {
    input = context.parse(await readBoundedBody(req, 160_000));
  } catch {
    return out({ error: "Check consent, schema, and request size." }, 400);
  }

  if (redactSensitive(JSON.stringify(input)).redactionCount)
    return out(
      { error: "Remove credentials before requesting analysis." },
      400,
    );

  const memory = buildBoundedContext({
    sources: input.sources,
    questions: input.questions,
    projectCategory: input.projectCategory,
    language: input.language,
    confirmedSummary: input.confirmedSummary,
    unclearSummary: input.unclearSummary,
    rejectedSummary: input.rejectedSummary,
    answeredQuestions: input.answeredQuestions,
    deferredOrSkipped: input.deferredOrSkipped,
    approvedVersionCount: input.approvedVersionCount,
  });

  try {
    const result = await runStructuredTask({
      taskHint: "full_discovery_analysis",
      systemInstruction: systemPromptForDiscovery(),
      userPrompt: JSON.stringify({
        sources: memory.sourcesForModel,
        alreadyAsked: memory.alreadyAsked,
        projectMemory: memory.contextSummary,
      }),
      repairPromptBuilder: (rawText, errMessage) =>
        `${systemPromptForRepair()} Error: ${errMessage}. Sources: ${JSON.stringify(
          memory.sourcesForModel,
        )}. Prior output: ${rawText.slice(0, 8000)}`,
      schema: analysis,
      postValidate: (parsed) =>
        grounded(
          grounded(parsed, memory.sourcesForModel, input.questions),
          input.sources,
          input.questions,
        ),
      consentGranted: input.consent,
      allowThirdPartyGateway: false,
      rateLimitBucket: "briefready-public-text",
      maxOutputTokens: 6000,
      timeoutMs: 50_000,
      redactionCount: memory.redactionCount,
    });

    return out(
      {
        ...result.data,
        _meta: {
          provider: result.provider,
          model: result.model,
          usage: result.usage,
          latencyMs: result.latencyMs,
          repaired: result.repaired,
          redactionCount: result.redactionCount,
        },
      },
      200,
      {
        "X-BriefReady-Provider": result.provider,
        "X-BriefReady-Model": result.model,
      },
    );
  } catch (err) {
    if (err instanceof AIError) {
      return out({ error: err.message, code: err.code }, err.status);
    }
    return out(
      {
        error:
          "Analysis timed out or failed evidence validation. No changes saved.",
      },
      502,
    );
  }
}
