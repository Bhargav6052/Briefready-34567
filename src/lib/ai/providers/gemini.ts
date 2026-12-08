import {
  AIError,
  type ProviderCallRequest,
  type ProviderRawResult,
} from "../types";
import { estimateTokens } from "../usage";

export async function callGemini(
  apiKey: string,
  req: ProviderCallRequest,
): Promise<ProviderRawResult> {
  const modelId = req.model.replace(/^models\//, "");
  const started = Date.now();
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
      true,
      "gemini",
    );
  }

  const latencyMs = Date.now() - started;

  if (!res.ok) {
    if (res.status === 429) {
      throw new AIError(
        "QUOTA_EXHAUSTED",
        "Gemini free quota or rate limit reached. Try again later or edit manually.",
        429,
        false,
        "gemini",
      );
    }
    if (res.status === 401 || res.status === 403 || res.status === 400) {
      throw new AIError(
        "PROVIDER_ERROR",
        "Gemini rejected the request configuration.",
        502,
        false,
        "gemini",
      );
    }
    throw new AIError(
      "PROVIDER_ERROR",
      "Gemini service temporarily unavailable.",
      502,
      true,
      "gemini",
    );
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
