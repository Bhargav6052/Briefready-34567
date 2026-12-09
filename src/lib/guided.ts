import type { AnalysisResult } from "./intelligence";
import type { Project, Snapshot } from "./project";

export function isBlockingQuestion(question: Project["questions"][number]) {
  return (
    !question.answer &&
    (question.status !== "Skipped" || question.priority === 1)
  );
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
