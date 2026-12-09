import { z } from "zod";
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
