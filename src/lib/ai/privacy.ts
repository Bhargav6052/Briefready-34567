import { AIError, type ProviderId } from "./types";

const SECRET_PATTERNS: readonly RegExp[] = [
  /\bAQ\.[0-9A-Za-z_-]{35,}\b/g,
  /\bAIza[0-9A-Za-z_-]{20,}\b/g,
  /\bsk-(?:apx-|proj-|live-|test-)?[0-9A-Za-z_-]{16,}\b/g,
  /\bsb_(?:publishable|secret)_[0-9A-Za-z_-]{12,}\b/g,
  /\bBearer\s+[0-9A-Za-z._-]{20,}\b/gi,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
];

export function redactSensitive(text: string): {
  sanitized: string;
  redactionCount: number;
} {
  let sanitized = text;
  let redactionCount = 0;
  for (const pattern of SECRET_PATTERNS) {
    sanitized = sanitized.replace(pattern, () => {
      redactionCount++;
      return "[REDACTED_SECRET]";
    });
  }
  return { sanitized, redactionCount };
}

export interface ProviderPolicyInput {
  provider: ProviderId;
  consentGranted: boolean;
  allowThirdPartyGateway: boolean;
  apinexEnabled: boolean;
  hasGeminiKey: boolean;
  hasApinexKey: boolean;
}

export function enforcePrivacyPolicy(input: ProviderPolicyInput): void {
  if (!input.consentGranted) {
    throw new AIError(
      "CONSENT_REQUIRED",
      "Explicit external AI processing consent is required.",
      400,
      false,
      input.provider,
    );
  }
  if (input.provider === "gemini") {
    if (!input.hasGeminiKey) {
      throw new AIError(
        "UNCONFIGURED",
        "Direct Gemini API key is not configured.",
        503,
        false,
        "gemini",
      );
    }
    return;
  }
  if (!input.apinexEnabled || !input.hasApinexKey) {
    throw new AIError(
      "UNCONFIGURED",
      "APInex gateway is disabled or missing credentials.",
      503,
      false,
      "apinex",
    );
  }
  if (!input.allowThirdPartyGateway) {
    throw new AIError(
      "PRIVACY_BLOCKED",
      "Project privacy settings restrict requests to direct providers; third-party gateway routing is blocked.",
      403,
      false,
      "apinex",
    );
  }
}
