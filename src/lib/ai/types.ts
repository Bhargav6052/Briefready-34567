export type ProviderId = "gemini" | "apinex";

export type AITaskType =
  | "full_discovery_analysis"
  | "requirement_extraction"
  | "ambiguity_detection"
  | "contradiction_detection"
  | "clarification_questions"
  | "dependency_analysis"
  | "project_summarization"
  | "scope_comparison"
  | "acceptance_criteria"
  | "readiness_assistance"
  | "multilingual_interpretation";

export type ModelTier = "free" | "paid";

export interface ModelSpec {
  id: string;
  provider: ProviderId;
  displayName: string;
  tier: ModelTier;
  structuredJson: boolean;
  maxInputChars: number;
  maxOutputTokens: number;
  supportsMultilingual: boolean;
  liveAudio: boolean;
  verified: boolean;
  notes: string;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  source: "provider" | "estimated";
}

export interface ProviderCallRequest {
  model: string;
  systemInstruction: string;
  userPrompt: string;
  jsonSchema?: Record<string, unknown>;
  maxOutputTokens: number;
  timeoutMs: number;
  temperature?: number;
}

export interface ProviderRawResult {
  text: string;
  usage: TokenUsage;
  latencyMs: number;
}

export interface OrchestratedResult<T> {
  data: T;
  provider: ProviderId;
  model: string;
  taskType: AITaskType;
  usage: TokenUsage;
  latencyMs: number;
  repaired: boolean;
  redactionCount: number;
}

export type AIErrorCode =
  | "UNCONFIGURED"
  | "CONSENT_REQUIRED"
  | "PRIVACY_BLOCKED"
  | "PAID_MODEL_BLOCKED"
  | "MODEL_NOT_ALLOWLISTED"
  | "RATE_LIMITED"
  | "QUOTA_EXHAUSTED"
  | "CIRCUIT_OPEN"
  | "TIMEOUT"
  | "VALIDATION_FAILED"
  | "PROVIDER_ERROR";

export class AIError extends Error {
  readonly code: AIErrorCode;
  readonly status: number;
  readonly retryable: boolean;
  readonly provider?: ProviderId;

  constructor(
    code: AIErrorCode,
    message: string,
    status: number,
    retryable = false,
    provider?: ProviderId,
    readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "AIError";
    this.code = code;
    this.status = status;
    this.retryable = retryable;
    this.provider = provider;
  }
}
