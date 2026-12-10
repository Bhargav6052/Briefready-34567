import { expect, it } from "vitest";
import {
  analysisDraft,
  analysisRequest,
  analysisFingerprint,
  isBlockingQuestion,
  latestMatchingSnapshot,
} from "./guided";
import type { Project } from "./project";
import { context } from "./intelligence";
import { buildBoundedContext } from "./ai/context";
const p: Project = {
  id: "demo",
  name: "Store",
  mode: "Developer",
  notes: "Original agreement",
  date: "2026-12-09T00:00:00Z",
  sources: ["Build a storefront"],
  items: [],
  questions: [],
  tasks: [],
  versions: [
    { items: [], notes: "Original agreement", date: "2026-12-09T00:00:00Z" },
  ],
};
it("reuses the same scope snapshot after a display-name edit and requires review after notes change", () => {
  expect(latestMatchingSnapshot({ ...p, name: "Updated display title" })).toBe(
    0,
  );
  expect(latestMatchingSnapshot({ ...p, notes: "Different obligations" })).toBe(
    -1,
  );
});
it("keeps skipped critical questions blocking and optional ones visible but nonblocking", () => {
  expect(
    isBlockingQuestion({ text: "Budget?", status: "Skipped", priority: 1 }),
  ).toBe(true);
  expect(
    isBlockingQuestion({ text: "Optional?", status: "Skipped", priority: 2 }),
  ).toBe(false);
  expect(
    isBlockingQuestion({ text: "Open?", status: "Open", priority: 2 }),
  ).toBe(true);
});
it("adds validated requirements as suggestions and preserves existing brief wording", () => {
  const patch = analysisDraft(p, {
    brief: "AI draft",
    requirements: [
      {
        text: "Create a storefront",
        category: "Scope",
        source: 0,
        quote: "Build a storefront",
        kind: "Explicit",
      },
    ],
    missing: [],
    recommendations: [],
    deliverables: [],
    questions: [],
  });
  expect(patch.notes).toBe(p.notes);
  expect(patch.items?.[0]).toMatchObject({
    status: "Proposed",
    client: false,
    developer: false,
  });
});

it("sends prior answers and deferred decisions without treating retained drafts as approvals", () => {
  const project: Project = {
    ...p,
    sources: ["Catalogue", "Only books"],
    questions: [
      {
        text: "Which products?",
        priority: 1,
        status: "Answered",
        answer: "Only books",
      },
      { text: "Optional theme?", priority: 2, status: "Skipped" },
    ],
    items: [
      {
        id: "item",
        category: "Scope",
        text: "Catalogue",
        quote: "Catalogue",
        source: 0,
        status: "Accepted",
        block: false,
        client: false,
        developer: false,
      },
    ],
  };
  const input = context.parse(analysisRequest(project, "Telugu"));
  expect(input.answeredQuestions).toEqual([
    { text: "Which products?", answer: "Only books" },
  ]);
  expect(input.deferredOrSkipped).toEqual(["Optional theme?"]);
  expect(input.confirmedSummary).toEqual([]);
  expect(input.unclearSummary).toEqual(["Catalogue"]);
  expect(input.approvedVersionCount).toBeUndefined();
  expect(input.language).toBe("Telugu");
  expect(analysisFingerprint(project)).not.toBe(
    analysisFingerprint({
      ...project,
      sources: [...project.sources, "Tamil books too"],
    }),
  );
});

it("keeps the newest answer inside a bounded context without changing source indexes", () => {
  const sources = [
    "a".repeat(35000),
    "b".repeat(35000),
    "c".repeat(35000),
    "Only Telugu books",
  ];
  const memory = buildBoundedContext({ sources, questions: [] });
  expect(memory.sourcesForModel[3]).toBe(sources[3]);
  expect(memory.sourcesForModel[0]).toBe(sources[0]);
  expect(memory.sourceOffsets).toEqual([0, 1, 2, 3]);
  expect(
    memory.sourcesForModel.reduce((n, s) => n + s.length, 0),
  ).toBeLessThanOrEqual(90100);
});

it("revalidates exact evidence at import, deduplicates suggestions and leaves history immutable", () => {
  const analysis = {
    brief: "Draft",
    requirements: [
      {
        text: "Catalogue",
        category: "Features",
        source: 0,
        quote: "Build a storefront",
        kind: "Explicit" as const,
      },
    ],
    missing: [],
    recommendations: [],
    deliverables: ["Catalogue", "Catalogue"],
    questions: [{ text: "Which books?", priority: 1 }],
  };
  const original = structuredClone(p);
  const first = analysisDraft(p, analysis);
  const second = analysisDraft({ ...p, ...first }, analysis);
  expect(second.items).toHaveLength(1);
  expect(second.tasks).toHaveLength(1);
  expect(second.questions).toHaveLength(1);
  expect(p).toEqual(original);
  expect(() =>
    analysisDraft(p, {
      ...analysis,
      requirements: [{ ...analysis.requirements[0], quote: "Invented" }],
    }),
  ).toThrow("Evidence mismatch");
});
