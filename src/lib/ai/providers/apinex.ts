import {
  AIError,
  type ProviderCallRequest,
  type ProviderRawResult,
} from "../types";
import { estimateTokens } from "../usage";

export async function callApinex(
  apiKey: string,
  baseUrl: string,
  req: ProviderCallRequest,
): Promise<ProviderRawResult> {
  const started = Date.now();
  const root = baseUrl.replace(/\/+$/, "");

  let res: Response;
  try {
    res = await fetch(`${root}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(req.timeoutMs),
      cache: "no-store",
      body: JSON.stringify({
        model: req.model,
        messages: [
          { role: "system", content: req.systemInstruction },
          { role: "user", content: req.userPrompt },
        ],
        response_format: { type: "json_object" },
        max_tokens: req.maxOutputTokens,
        temperature: req.temperature ?? 0.2,
      }),
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    throw new AIError(
      isTimeout ? "TIMEOUT" : "PROVIDER_ERROR",
      isTimeout
        ? "APInex request timed out. No changes saved."
        : "APInex connection failed. No changes saved.",
      isTimeout ? 504 : 502,
      true,
      "apinex",
    );
  }

  const latencyMs = Date.now() - started;

  if (!res.ok) {
    if (res.status === 429) {
      throw new AIError(
        "QUOTA_EXHAUSTED",
        "APInex rate limit or daily free quota reached.",
        429,
        false,
        "apinex",
      );
    }
    if (res.status === 402) {
      throw new AIError(
        "PAID_MODEL_BLOCKED",
        "APInex reported insufficient paid balance; paid usage is prohibited.",
        403,
        false,
        "apinex",
      );
    }
    if (res.status === 401 || res.status === 403 || res.status === 400) {
      throw new AIError(
        "PROVIDER_ERROR",
        "APInex declined the request or credentials.",
        502,
        false,
        "apinex",
      );
    }
    throw new AIError(
      "PROVIDER_ERROR",
      "APInex service temporarily unavailable.",
      502,
      true,
      "apinex",
    );
  }

  const payload = (await res.json()) as {
    choices?: Array<{ message?: { content?: string }; finish_reason?: string }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
    };
  };

  const text = payload.choices?.[0]?.message?.content;
  if (!text) {
    throw new AIError(
      "VALIDATION_FAILED",
      "APInex returned an empty response.",
      502,
      false,
      "apinex",
    );
  }

  const hasUsage =
    typeof payload.usage?.prompt_tokens === "number" &&
    typeof payload.usage?.completion_tokens === "number";
  const inputTokens = hasUsage
    ? payload.usage!.prompt_tokens!
    : estimateTokens(req.systemInstruction + req.userPrompt);
  const outputTokens = hasUsage
    ? payload.usage!.completion_tokens!
    : estimateTokens(text);

  return {
    text,
    latencyMs,
    usage: {
      inputTokens,
      outputTokens,
      totalTokens: payload.usage?.total_tokens ?? inputTokens + outputTokens,
      source: hasUsage ? "provider" : "estimated",
    },
  };
}

export async function discoverApinexModels(
  apiKey: string,
  baseUrl = "https://api.apinex.bond/v1",
) {
  const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/models`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`APInex models failed: HTTP ${res.status}`);
  return res.json();
}
