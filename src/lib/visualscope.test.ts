import { expect, it } from "vitest";
import { recordedDependencyGraph, validateVisual } from "./visualscope";
const id = crypto.randomUUID();
const node = {
  id: "catalogue",
  label: "Catalogue",
  description: "Search books",
  requirements: [id],
  blocks: ["Search", "Results"],
};
const graph = { title: "Catalogue", nodes: [node], edges: [] };
it("checks node IDs, relationships and original requirement membership", () => {
  expect(validateVisual(graph, new Set([id]))).toEqual(graph);
  for (const candidate of [
    { ...graph, nodes: [node, node] },
    {
      ...graph,
      edges: [{ from: "catalogue", to: "unknown", label: "browse" }],
    },
    { ...graph, nodes: [{ ...node, requirements: [crypto.randomUUID()] }] },
  ])
    expect(() => validateVisual(candidate, new Set([id]))).toThrow();
});

it("renders only actual dependencies between selected requirements", () => {
  const dependency = crypto.randomUUID(),
    other = crypto.randomUUID();
  const graph = recordedDependencyGraph([
    {
      id,
      text: "Analytics",
      quote: "Show analytics",
      needs: [dependency, dependency, other],
    },
    { id: dependency, text: "Import", quote: "Import data" },
  ]);
  expect(graph.nodes.map((n) => n.requirements)).toEqual([[id], [dependency]]);
  expect(graph.edges).toEqual([
    { from: "requirement-1", to: "requirement-0", label: "Required by" },
  ]);
});
