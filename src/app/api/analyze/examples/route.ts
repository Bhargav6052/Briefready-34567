import { readBoundedBody } from "../../../../lib/ai/request";
import { z } from "zod";
import { runStructuredTask } from "../../../../lib/ai/orchestrator";
import { systemPromptForExamples } from "../../../../lib/ai/prompts";
import { redactSensitive } from "../../../../lib/ai/privacy";
import { AIError } from "../../../../lib/ai/types";
import { examplesSchema } from "../../../../lib/intelligence";

const requestSchema = z.strictObject({
  consent: z.literal(true),
  question: z.string().trim().min(1).max(1000),
  projectSummary: z.string().trim().max(4000).optional(),
  projectCategory: z.string().trim().max(60).optional(),
  language: z.string().trim().max(60).optional(),
  allowThirdPartyGateway: z.boolean().optional(),
});

export async function POST(req: Request) {
  const out = (value: unknown, status = 200) =>
    Response.json(value, { status, headers: { "Cache-Control": "no-store" } });

  const expectedOrigin = process.env.APP_ORIGIN || new URL(req.url).origin;
  const contentType = req.headers.get("content-type")?.split(";")[0]?.trim();
  if (
    req.headers.get("origin") !== expectedOrigin ||
    contentType !== "application/json"
  ) {
    return out({ error: "Request denied." }, 403);
  }

  let body;
  try {
    body = requestSchema.parse(await readBoundedBody(req, 24_000));
  } catch {
    return out({ error: "Invalid example request." }, 400);
  }

  if (redactSensitive(JSON.stringify(body)).redactionCount)
    return out(
      { error: "Remove credentials before requesting examples." },
      400,
    );
  try {
    const result = await runStructuredTask({
      taskHint: "clarification_questions",
      systemInstruction: systemPromptForExamples(),
      userPrompt: JSON.stringify({
        question: body.question,
        projectCategory: body.projectCategory || "General",
        projectSummary: body.projectSummary || "",
        language: body.language || "Automatic",
      }),
      schema: examplesSchema,
      consentGranted: body.consent,
      allowThirdPartyGateway: false,
      rateLimitBucket: "briefready-public-text",
      maxOutputTokens: 1200,
      timeoutMs: 25_000,
    });

    return out({
      ...result.data,
      _meta: {
        provider: result.provider,
        model: result.model,
        usage: result.usage,
      },
    });
  } catch (err) {
    if (err instanceof AIError) {
      return out({ error: err.message, code: err.code }, err.status);
    }
    return out({ error: "Could not load examples right now." }, 502);
  }
}
