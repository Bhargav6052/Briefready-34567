import { expect, it } from "vitest";
import {
  recordedDependencyGraph,
  recordedVisual,
  visualRequirements,
  visualKinds,
  validateVisual,
} from "./visualscope";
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

it("excludes proposals, exclusions and blockers, and requires cloud client confirmation", () => {
  const item = {
    id,
    text: "Catalogue",
    category: "Features",
    quote: "Catalogue",
    source: 0,
    status: "Accepted",
    client: false,
    developer: false,
    block: false,
  };
  const items = [
    item,
    { ...item, id: "blocked", block: true },
    { ...item, id: "excluded", category: "Exclusions" },
    { ...item, id: "proposal", status: "Proposed" },
  ];
  expect(visualRequirements(items, false)).toEqual([item]);
  expect(visualRequirements(items, true)).toEqual([]);
  expect(visualRequirements([{ ...item, client: true }], true)).toHaveLength(1);
});

it.each(visualKinds)(
  "builds a local %s outline without inventing screens or transitions",
  (kind) => {
    const items = [
      {
        id,
        text: "Catalogue",
        quote: "Catalogue",
        category: "Features",
        source: 0,
        status: "Accepted",
        client: true,
        developer: false,
        block: false,
      },
    ];
    const before = structuredClone(items);
    const visual = recordedVisual(kind, items);
    expect(visual.nodes).toHaveLength(1);
    expect(visual.nodes[0].requirements).toEqual([id]);
    expect(visual.nodes[0].label).toBe("Catalogue");
    expect(visual.edges).toEqual([]);
    expect(items).toEqual(before);
  },
);
