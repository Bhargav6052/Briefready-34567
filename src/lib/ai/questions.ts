import { CATEGORY_CHECKLISTS, type ProjectCategory } from "./prompts";

export interface QuestionPriorityWeights {
  scopeImpact: number;
  blockerImpact: number;
  costTimeImpact: number;
  misunderstandingRisk: number;
  dependencyImpact: number;
}

/**
 * Configurable heuristic weights (not empirical measurements):
 * Scope 30%, Blockers 25%, Cost/Time 20%, Misunderstanding 15%, Dependencies 10%.
 */
export const DEFAULT_QUESTION_WEIGHTS: QuestionPriorityWeights = {
  scopeImpact: 0.3,
  blockerImpact: 0.25,
  costTimeImpact: 0.2,
  misunderstandingRisk: 0.15,
  dependencyImpact: 0.1,
};

export interface RankableQuestion {
  text: string;
  priority: number;
  status?: string;
  answer?: string;
  clientNote?: string;
  developerNote?: string;
  factors?: Partial<QuestionPriorityWeights>;
}

export function scoreQuestion(
  q: RankableQuestion,
  weights = DEFAULT_QUESTION_WEIGHTS,
): number {
  if (q.factors) {
    const f = q.factors;
    return (
      (f.scopeImpact ?? 0.5) * weights.scopeImpact +
      (f.blockerImpact ?? 0.5) * weights.blockerImpact +
      (f.costTimeImpact ?? 0.5) * weights.costTimeImpact +
      (f.misunderstandingRisk ?? 0.5) * weights.misunderstandingRisk +
      (f.dependencyImpact ?? 0.5) * weights.dependencyImpact
    );
  }
  const lower = q.text.toLowerCase();
  const scopeSignal =
    /\b(scope|feature|exclude|mvp|page|screen|workflow|module|include)\b/.test(
      lower,
    )
      ? 1
      : 0.45;
  const blockerSignal =
    /\b(blocker|must|launch|auth|payment|api|platform|ios|android|required)\b/.test(
      lower,
    )
      ? 1
      : 0.4;
  const costSignal =
    /\b(budget|cost|price|timeline|deadline|week|month|date)\b/.test(lower)
      ? 1
      : 0.35;
  const ambiguitySignal =
    /\b(mean|clarify|simple|fast|modern|secure|scalable|similar|example)\b/.test(
      lower,
    )
      ? 1
      : 0.45;
  const depSignal =
    /\b(depend|integrat|third-party|webhook|hosting|domain|data|import)\b/.test(
      lower,
    )
      ? 1
      : 0.35;

  const heuristic =
    scopeSignal * weights.scopeImpact +
    blockerSignal * weights.blockerImpact +
    costSignal * weights.costTimeImpact +
    ambiguitySignal * weights.misunderstandingRisk +
    depSignal * weights.dependencyImpact;

  // Priority 1/2/3 anchors ordering while heuristic breaks ties cleanly.
  const priorityBonus = q.priority === 1 ? 2 : q.priority === 2 ? 1 : 0;
  return priorityBonus + heuristic;
}

export function rankQuestions<T extends RankableQuestion>(
  questions: readonly T[],
  weights = DEFAULT_QUESTION_WEIGHTS,
): T[] {
  return [...questions].sort(
    (a, b) => scoreQuestion(b, weights) - scoreQuestion(a, weights),
  );
}

export function guidancePromptsForCategory(
  category?: ProjectCategory,
  alreadyAsked: readonly string[] = [],
): readonly string[] {
  if (!category || !(category in CATEGORY_CHECKLISTS)) return [];
  const asked = new Set(alreadyAsked.map((s) => s.trim().toLowerCase()));
  return CATEGORY_CHECKLISTS[category].filter(
    (q) => !asked.has(q.trim().toLowerCase()),
  );
}
