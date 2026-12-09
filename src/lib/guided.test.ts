import { expect, it } from "vitest";
import {
  analysisDraft,
  isBlockingQuestion,
  latestMatchingSnapshot,
} from "./guided";
import type { Project } from "./project";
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
