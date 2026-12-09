import type { z } from "zod";
import { redactSensitive } from "./privacy";
import { AIError } from "./types";
import { runStructuredTask } from "./orchestrator";

export async function generateJson<T>(
  schema: z.ZodType<T>,
  systemInstruction: string,
  userPrompt: string,
  options: { timeoutMs?: number; maxOutputTokens?: number } = {},
) {
  if (redactSensitive(userPrompt).redactionCount)
    throw new AIError(
      "PRIVACY_BLOCKED",
      "Remove API keys or credentials before requesting analysis.",
      400,
    );
  const result = await runStructuredTask({
    schema,
    systemInstruction,
    userPrompt,
    consentGranted: true,
    allowThirdPartyGateway: false,
    rateLimitBucket: "briefready-public-text",
    timeoutMs: options.timeoutMs ?? 24000,
    maxOutputTokens: options.maxOutputTokens ?? 6000,
  });
  return result.data;
}
