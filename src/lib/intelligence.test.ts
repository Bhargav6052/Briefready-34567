import { it, expect } from "vitest";
import { grounded, blockers, handover } from "./intelligence";
const result = {
  brief: "Draft",
  requirements: [
    {
      text: "Search",
      category: "Features",
      source: 0,
      quote: "Search",
      kind: "Explicit",
    },
  ],
  missing: [],
  recommendations: [],
  deliverables: [],
  questions: [{ text: "When?", priority: 2 }],
};
it("rejects invented evidence and incorrect source indexes", () => {
  expect(() => grounded(result, ["Other"], [])).toThrow();
  expect(() => grounded(result, ["Other", "Search"], [])).toThrow();
});
it("removes repeated questions", () =>
  expect(grounded(result, ["Search"], ["when"]).questions).toEqual([]));
it("keeps blocked work outside approved handover", () => {
  const p = {
    id: "x",
    name: "Test",
    mode: "Client",
    date: "",
    notes: "",
    sources: ["Search"],
    questions: [],
    tasks: [],
    versions: [],
    items: [
      {
        ...result.requirements[0],
        id: "i",
        status: "Accepted",
        client: true,
        developer: true,
        block: true,
      },
    ],
  };
  expect(blockers(p)).toContain("Critical blocker · Search");
  expect(handover(p)).toContain("## Features\nTo be confirmed");
});
