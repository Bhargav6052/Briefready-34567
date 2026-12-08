import { expect, it } from "vitest";
import { alignmentReport } from "./alignment-report";
import type { Project } from "./project";
const p: Project = {
  id: "project",
  name: "Shop",
  mode: "Developer",
  sources: ["Build a shop"],
  date: "",
  notes: "",
  versions: [],
  tasks: [],
  questions: [{ text: "Which search fields?", status: "Open", priority: 1 }],
  items: [
    {
      id: "req",
      text: "Search",
      category: "Features",
      source: 0,
      quote: "Build a shop",
      status: "Proposed",
      client: false,
      developer: false,
      block: false,
    },
  ],
};
it("keeps statement evidence and distinguishes possible differences from agreed facts", () => {
  const report = alignmentReport(
    p,
    "req",
    "Include title search",
    "Exclude title search",
  );
  expect(
    report.find((f) => f.label === "Possible scope conflict")?.evidence,
  ).toEqual(["Include title search", "Exclude title search"]);
  expect(report.map((f) => f.label)).toEqual(
    expect.arrayContaining([
      "Scope addition awaiting review",
      "Open project decisions",
      "Unconfirmed deadline",
      "Unconfirmed budget",
      "Responsibility not recorded",
    ]),
  );
  expect(
    alignmentReport(p, "other", "Include search", "Exclude search"),
  ).toEqual([]);
});
