import {
  AIError,
  type AITaskType,
  type ModelSpec,
  type ProviderId,
} from "./types";

/**
 * Verified and candidate model capability registry.
 * Only models explicitly listed here can be routed, and `tier: "paid"` is
 * blocked unless AI_ALLOW_PAID_MODELS=true is explicitly set by the owner.
 */
export const MODEL_ALLOWLIST: readonly ModelSpec[] = [
  {
    id: "gemini-3.5-flash",
    provider: "gemini",
    displayName: "Gemini 3.5 Flash",
    tier: "free",
    structuredJson: true,
    maxInputChars: 120000,
    maxOutputTokens: 8192,
    supportsMultilingual: true,
    liveAudio: false,
    verified: true,
    notes: "Verified via v1beta/models and live structured JSON generation.",
  },
  {
    id: "gemini-2.5-flash",
    provider: "gemini",
    displayName: "Gemini 2.5 Flash",
    tier: "free",
    structuredJson: true,
    maxInputChars: 120000,
    maxOutputTokens: 8192,
    supportsMultilingual: true,
    liveAudio: false,
    verified: false,
    notes: "Listed in the model catalog but rejected for this project.",
  },
  {
    id: "gemini-3.5-flash-lite",
    provider: "gemini",
    displayName: "Gemini 3.5 Flash-Lite",
    tier: "free",
    structuredJson: true,
    maxInputChars: 100000,
    maxOutputTokens: 4096,
    supportsMultilingual: true,
    liveAudio: false,
    verified: true,
notes: "Local structured JSON compatibility tested. Production verification pending.",
  },
  {
    id: "gemini-3.8-flash",
    provider: "gemini",
    displayName: "Gemini 3.8 Flash",
    tier: "free",
    structuredJson: true,
    maxInputChars: 120000,
    maxOutputTokens: 8192,
    supportsMultilingual: true,
    liveAudio: false,
    verified: false,
    notes: "Listed in the catalog. Generation was not verified.",
  },
  {
    id: "models/gemini-4-live",
    provider: "gemini",
    displayName: "Gemini 4 Live",
    tier: "free",
    structuredJson: false,
    maxInputChars: 64000,
    maxOutputTokens: 4096,
    supportsMultilingual: true,
    liveAudio: true,
    verified: true,
    notes:
      "Verified ephemeral token + BidiGenerateContentConstrained handshake.",
  },
  {
    id: "models/gemini-3.8-live",
    provider: "gemini",
    displayName: "Gemini 3.8 Live",
    tier: "free",
    structuredJson: false,
    maxInputChars: 64000,
    maxOutputTokens: 4096,
    supportsMultilingual: true,
    liveAudio: true,
    verified: false,
    notes: "Unverified candidate.",
  },
  {
    id: "free/gemini-3.8-flash",
    provider: "apinex",
    displayName: "APInex Free Gemini 3.8 Flash",
    tier: "free",
    structuredJson: true,
    maxInputChars: 100000,
    maxOutputTokens: 6000,
    supportsMultilingual: true,
    liveAudio: false,
    verified: false,
    notes:
      "Documented on apinex.bond/developers/models.md; unverified without APINEX_API_KEY.",
  },
  {
    id: "free/gemini-4-hydrogen",
    provider: "apinex",
    displayName: "APInex Free Gemini 4 Hydrogen",
    tier: "free",
    structuredJson: true,
    maxInputChars: 100000,
    maxOutputTokens: 6000,
    supportsMultilingual: true,
    liveAudio: false,
    verified: false,
    notes:
      "Documented on apinex.bond/developers/models.md; unverified without APINEX_API_KEY.",
  },
  {
    id: "free/deepseek-v4.1-flash",
    provider: "apinex",
    displayName: "APInex Free DeepSeek V4.1 Flash",
    tier: "free",
    structuredJson: true,
    maxInputChars: 80000,
    maxOutputTokens: 4096,
    supportsMultilingual: true,
    liveAudio: false,
    verified: false,
    notes:
      "Documented on apinex.bond/developers/models.md; unverified without APINEX_API_KEY.",
  },
  {
    id: "free/qwen-3.8-max",
    provider: "apinex",
    displayName: "APInex Free Qwen 3.8 Max",
    tier: "free",
    structuredJson: true,
    maxInputChars: 80000,
    maxOutputTokens: 4096,
    supportsMultilingual: true,
    liveAudio: false,
    verified: false,
    notes:
      "Documented on apinex.bond/developers/models.md; unverified without APINEX_API_KEY.",
  },
] as const;

export function findModelSpec(
  provider: ProviderId,
  modelId: string,
): ModelSpec | undefined {
  const normalized = modelId.replace(/^models\//, "");
  return MODEL_ALLOWLIST.find(
    (m) =>
      m.provider === provider &&
      (m.id === modelId || m.id.replace(/^models\//, "") === normalized),
  );
}

export function assertModelAllowed(
  provider: ProviderId,
  modelId: string,
  allowPaidModels: boolean,
): ModelSpec {
  const spec = findModelSpec(provider, modelId);
  if (!spec) {
    throw new AIError(
      "MODEL_NOT_ALLOWLISTED",
      `Model "${modelId}" is not in the authorized ${provider} allowlist.`,
      403,
      false,
      provider,
    );
  }
  if (spec.tier === "paid" && !allowPaidModels) {
    throw new AIError(
      "PAID_MODEL_BLOCKED",
      `Model "${modelId}" requires paid billing and AI_ALLOW_PAID_MODELS is disabled.`,
      403,
      false,
      provider,
    );
  }
  return spec;
}

export function classifyTask(hint?: string): AITaskType {
  switch (hint) {
    case "requirement_extraction":
    case "ambiguity_detection":
    case "contradiction_detection":
    case "clarification_questions":
    case "dependency_analysis":
    case "project_summarization":
    case "scope_comparison":
    case "acceptance_criteria":
    case "readiness_assistance":
    case "multilingual_interpretation":
      return hint;
    default:
      return "full_discovery_analysis";
  }
}

export function selectModelForTask(
  provider: ProviderId,
  task: AITaskType,
  model: string,
  allowPaid: boolean,
) {
  const spec = assertModelAllowed(provider, model, allowPaid);
  if (!spec.verified || !spec.structuredJson)
    throw new AIError(
      "MODEL_NOT_ALLOWLISTED",
      "No verified structured model for " + task + ".",
      503,
      false,
      provider,
    );
  return spec;
}
