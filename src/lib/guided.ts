import { grounded, type AnalysisResult } from "./intelligence";
import type { Project, Snapshot } from "./project";

export function isBlockingQuestion(question: Project["questions"][number]) {
  return (
    !question.answer?.trim() &&
    (question.status !== "Skipped" || question.priority === 1)
  );
}

/** Both discovery surfaces use the same bounded memory. Draft retention is not approval. */
export function analysisRequest(project: Project, language = "Automatic") {
  const wording = (items: Project["items"], count: number) =>
    items.map((i) => i.text.slice(0, 1000)).slice(0, count);
  return {
    consent: true as const,
    sources: project.sources,
    questions: project.questions.map((q) => q.text).slice(-100),
    language,
    confirmedSummary: wording(
      project.items.filter(
        (i) => i.status === "Accepted" && i.client && !i.block,
      ),
      30,
    ),
    unclearSummary: wording(
      project.items.filter(
        (i) =>
          i.status !== "Rejected" &&
          (!i.client || i.block || i.status !== "Accepted"),
      ),
      20,
    ),
    rejectedSummary: wording(
      project.items.filter((i) => i.status === "Rejected"),
      20,
    ),
    answeredQuestions: project.questions
      .filter((q) => q.answer?.trim())
      .slice(-30)
      .map((q) => ({
        text: q.text.slice(0, 1000),
        answer: q.answer!.slice(0, 4000),
      })),
    deferredOrSkipped: project.questions
      .filter((q) => ["Deferred", "Skipped"].includes(q.status))
      .map((q) => q.text.slice(0, 1000))
      .slice(-20),
    // Versions are snapshots, not proof of independent approvals.
  };
}

export function analysisFingerprint(project: Project) {
  return JSON.stringify([project.sources, project.questions, project.items]);
}

export function latestMatchingSnapshot(
  project: Project,
  draft: Snapshot = project,
) {
  for (let index = project.versions.length - 1; index >= 0; index--) {
    const saved = project.versions[index];
    if (
      saved.notes === draft.notes &&
      JSON.stringify(saved.items) === JSON.stringify(draft.items)
    )
      return index;
  }
  return -1;
}

export function analysisDraft(
  project: Project,
  analysis: AnalysisResult,
): Partial<Project> {
  // Recheck at import time too: a delayed response must not bypass evidence checks.
  analysis = grounded(
    analysis,
    project.sources,
    project.questions.map((q) => q.text),
  );
  const existing = new Set(
    project.items.map((item) =>
      JSON.stringify([item.text, item.source, item.quote]),
    ),
  );
  return {
    notes: project.notes || analysis.brief,
    items: [
      ...project.items,
      ...analysis.requirements
        .filter((r) => {
          const key = JSON.stringify([r.text, r.source, r.quote]);
          if (existing.has(key)) return false;
          existing.add(key);
          return true;
        })
        .map(({ kind, ...r }) => ({
          ...r,
          id: crypto.randomUUID(),
          status: kind === "Explicit" ? "Proposed" : "Unclear",
          block: kind === "Conflict",
          client: false,
          developer: false,
        })),
    ],
    questions: [
      ...project.questions,
      ...analysis.questions
        .filter((q) => !project.questions.some((old) => old.text === q.text))
        .map((q) => ({ text: q.text, priority: q.priority, status: "Open" })),
    ],
    tasks: [
      ...project.tasks,
      ...new Set(
        analysis.deliverables.filter(
          (text) => !project.tasks.some((task) => task.text === text),
        ),
      ),
    ].map((task) =>
      typeof task === "string" ? { text: task, done: false } : task,
    ),
  };
}
