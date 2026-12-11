import { expect, it } from "vitest";
import { brief, type Project, type Item } from "./project";
import { briefDocument } from "./exports";

const item: Item = {
  id: "one",
  category: "Features",
  text: "Search Tamil books",
  quote: "தமிழ்",
  source: 0,
  status: "Accepted",
  client: false,
  developer: false,
  block: false,
};
const project: Project = {
  id: "p",
  name: "Library",
  mode: "Client",
  notes: "",
  date: "",
  sources: ["தமிழ் புத்தகங்கள்"],
  items: [item],
  questions: [{ text: "Budget?", status: "Open", priority: 1 }],
  tasks: [{ text: "Search UI", done: false }],
  versions: [],
};

it("exports retained guest requirements with pending approvals, exact evidence and missing decisions", () => {
  const text = brief(project);
  expect(text).toContain(
    "Draft requirements retained for review (not an agreement)\n\nFeatures · Search Tamil books",
  );
  expect(text).toContain(
    "Client intent: pending · Developer feasibility: pending",
  );
  expect(text).toContain("Source 1: “தமிழ்”");
  expect(text).toContain("Budget?\nTo be confirmed");
  expect(text).toContain("[ ] Search UI");
  expect(text).toContain("தமிழ் புத்தகங்கள்");
});

it("keeps blockers and rejected proposals outside confirmed client intent", () => {
  const text = brief({
    ...project,
    items: [
      { ...item, client: true, block: true },
      { ...item, id: "two", text: "Payments", status: "Rejected" },
    ],
  });
  expect(text).toContain("Features\nTo be confirmed");
  expect(text).toContain("Blocker · Features · Search Tamil books");
  expect(text).toContain(
    "Rejected proposals (do not implement)\n\nFeatures · Payments",
  );
});

it("escapes untrusted HTML, preserves Unicode and produces a script-free printable document", () => {
  const html = briefDocument({
    ...project,
    name: '<script>alert("x")</script>',
    notes: "<img src=x onerror=alert(1)> & हिंदी తెలుగు தமிழ்",
  });
  expect(html).not.toContain("<script>");
  expect(html).not.toContain("<img");
  expect(html).toContain("&lt;img");
  expect(html).toContain("हिंदी తెలుగు தமிழ்");
  expect(html).toContain("default-src 'none'");
  expect(html).toContain("@media print");
});
