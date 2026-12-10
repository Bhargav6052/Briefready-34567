import { z } from "zod";
import type { Item } from "./project";
export const visualKinds = [
  "Sitemap",
  "Screen hierarchy",
  "Wireframe",
  "User journey",
  "Feature dependency",
  "Client and developer flow",
] as const;
export const visualKind = z.enum(visualKinds);
const identifier = z.string().regex(/^[a-zA-Z0-9_-]{1,32}$/);
export const visualGraph = z.strictObject({
  title: z.string().trim().min(1).max(120),
  nodes: z
    .array(
      z.strictObject({
        id: identifier,
        label: z.string().trim().min(1).max(100),
        description: z.string().max(500),
        requirements: z.array(z.uuid()).min(1).max(8),
        blocks: z.array(z.string().trim().min(1).max(100)).max(8),
      }),
    )
    .min(1)
    .max(20),
  edges: z
    .array(
      z.strictObject({
        from: identifier,
        to: identifier,
        label: z.string().trim().min(1).max(100),
      }),
    )
    .max(40),
});
export type VisualGraph = z.infer<typeof visualGraph>;
export type VisualKind = z.infer<typeof visualKind>;
export function visualRequirements(items: Item[], cloud: boolean) {
  return items.filter(
    (i) =>
      i.status === "Accepted" &&
      !i.block &&
      i.category !== "Exclusions" &&
      (!cloud || i.client),
  );
}

/** Local outlines reuse only recorded wording. Layout never creates new product scope. */
export function recordedVisual(
  kind: VisualKind,
  requirements: Item[],
): VisualGraph {
  if (kind === "Feature dependency")
    return recordedDependencyGraph(requirements);
  const graph = {
    title: kind + " · confirmed requirements outline",
    nodes: requirements.map((r, index) => ({
      id: "requirement-" + index,
      label: r.text.slice(0, 100),
      description:
        r.quote.slice(0, 500) ||
        "Manually authored requirement; no source quotation.",
      requirements: [r.id],
      blocks: kind === "Wireframe" ? [r.text.slice(0, 100)] : [],
    })),
    edges: [],
  };
  // Navigation, sequencing and dependencies remain absent until a person records them.
  return validateVisual(graph, new Set(requirements.map((r) => r.id)));
}
export function validateVisual(raw: unknown, allowed: Set<string>) {
  const graph = visualGraph.parse(raw);
  const ids = new Set(graph.nodes.map((n) => n.id));
  if (
    ids.size !== graph.nodes.length ||
    graph.nodes.some((n) => n.requirements.some((id) => !allowed.has(id))) ||
    graph.edges.some(
      (e) => !ids.has(e.from) || !ids.has(e.to) || e.from === e.to,
    )
  )
    throw Error("Invalid visual references.");
  return graph;
}

export function recordedDependencyGraph(
  requirements: { id: string; text: string; quote: string; needs?: string[] }[],
): VisualGraph {
  const nodes = requirements.map((r, i) => ({
    id: "requirement-" + i,
    label: r.text.slice(0, 100),
    description: r.quote.slice(0, 500),
    requirements: [r.id],
    blocks: [],
  }));
  const nodeIds = new Map(requirements.map((r, i) => [r.id, nodes[i].id]));
  const edges = requirements.flatMap((r) =>
    [...new Set(r.needs ?? [])].flatMap((upstream) => {
      const from = nodeIds.get(upstream),
        to = nodeIds.get(r.id);
      return from && to && from !== to
        ? [{ from, to, label: "Required by" }]
        : [];
    }),
  );
  if (edges.length > 40)
    throw Error(
      "Select fewer requirements to keep the diagram under 40 connections.",
    );
  return validateVisual(
    { title: "Recorded feature dependencies", nodes, edges },
    new Set(nodeIds.keys()),
  );
}
