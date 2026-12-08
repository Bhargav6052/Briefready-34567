import { redactSensitive } from "./privacy";

export interface BriefMemoryInput {
  sources: string[];
  questions: string[];
  answeredQuestions?: Array<{ text: string; answer: string }>;
  deferredOrSkipped?: string[];
  confirmedSummary?: string[];
  unclearSummary?: string[];
  rejectedSummary?: string[];
  approvedVersionCount?: number;
  projectCategory?: string;
  language?: string;
}

export interface BoundedContext {
  sourcesForModel: string[];
  sourceOffsets: number[];
  alreadyAsked: string[];
  contextSummary: Record<string, unknown>;
  redactionCount: number;
}

const MAX_TOTAL_SOURCE_CHARS = 90_000;
const MAX_SINGLE_SOURCE_CHARS = 35_000;

/**
 * Rebuilds a bounded, privacy-redacted project memory payload for the AI provider.
 * Preserves exact source indices [0..N-1] so quotes returned by the model match
 * the authoritative `sources` array without sending unbounded conversation history.
 */
export function buildBoundedContext(input: BriefMemoryInput): BoundedContext {
  let remaining = MAX_TOTAL_SOURCE_CHARS;
  let redactionCount = 0;
  const sourcesForModel: string[] = [];
  const sourceOffsets: number[] = [];

  for (let i = 0; i < input.sources.length; i++) {
    const raw = input.sources[i] ?? "";
    const { sanitized, redactionCount: count } = redactSensitive(raw);
    redactionCount += count;

    if (remaining <= 0) {
      sourcesForModel.push("[Truncated due to context budget]");
      sourceOffsets.push(0);
      continue;
    }
    const sliceLimit = Math.min(MAX_SINGLE_SOURCE_CHARS, remaining);
    const bounded =
      sanitized.length > sliceLimit ? sanitized.slice(0, sliceLimit) : sanitized;
    sourcesForModel.push(bounded);
    sourceOffsets.push(i);
    remaining -= bounded.length;
  }

  const contextSummary: Record<string, unknown> = {
    sourceCount: input.sources.length,
    projectCategory: input.projectCategory || "Auto-detect",
    preferredLanguage: input.language || "Automatic",
    approvedVersionCount: input.approvedVersionCount ?? 0,
    confirmedRequirements: (input.confirmedSummary ?? []).slice(0, 25),
    unclearRequirements: (input.unclearSummary ?? []).slice(0, 15),
    rejectedProposals: (input.rejectedSummary ?? []).slice(0, 15),
    answeredQuestions: (input.answeredQuestions ?? [])
      .slice(-15)
      .map((q) => ({ text: q.text, answer: q.answer.slice(0, 400) })),
    deferredOrSkipped: (input.deferredOrSkipped ?? []).slice(-10),
  };

  return {
    sourcesForModel,
    sourceOffsets,
    alreadyAsked: input.questions.slice(0, 100),
    contextSummary,
    redactionCount,
  };
}
