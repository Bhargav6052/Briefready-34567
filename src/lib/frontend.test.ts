import { it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { Hero, Tour } from "../app/ui";
import { changes, brief, type Project } from "./project";
it("offers both perspectives and accessible scene controls", () => {
  const html = render(createElement(Hero));
  for (const text of [
    "mode=Client",
    "mode=Developer",
    "Next stage",
    "Structure the brief",
  ])
    expect(html).toContain(text);
});
it("starts the tour at capture", () =>
  expect(render(createElement(Tour))).toContain("Keep the original words"));
it("keeps proposals outside confirmed scope and reports revision changes", () => {
  const item = {
    id: "1",
    category: "Scope",
    text: "Catalogue",
    quote: "",
    source: 0,
    status: "Proposed",
    client: false,
    developer: false,
    block: false,
  };
  const p: Project = {
    name: "Test",
    mode: "Client",
    id: "p",
    items: [item],
    notes: "",
    sources: [],
    tasks: [],
    questions: [],
    versions: [],
    date: "",
  };
  expect(brief(p)).toContain("Scope\nTo be confirmed");
  expect(changes([], p.items)).toEqual(["Added · Catalogue"]);
  expect(changes(p.items, [])).toEqual(["Removed · Catalogue"]);
  item.status = "Accepted";
  item.client = true;
  expect(brief(p)).toContain("Scope\nCatalogue");
  expect(changes(p.items, [{ ...item, text: "Shop" }])).toEqual([
    "Modified · Shop",
  ]);
});
