import type { Item } from "./project";

type DirectChange = {
  id: string;
  name: string;
  action: "Added" | "Removed" | "Changed";
  fields: string[];
  excluded: boolean;
};

function changedFields(previous: Item, current: Item) {
  const fields: string[] = [];
  if (previous.text !== current.text) fields.push("wording");
  if (previous.category !== current.category) fields.push("category");
  if (previous.status !== current.status) fields.push("review state");
  if (previous.source !== current.source || previous.quote !== current.quote)
    fields.push("source evidence");
  if (previous.block !== current.block) fields.push("blocker");
  if (
    [...new Set(previous.needs)].sort().join(",") !==
    [...new Set(current.needs)].sort().join(",")
  )
    fields.push("dependencies");
  return fields;
}

export function scopeImpact(baseline: Item[], comparison: Item[]) {
  const prior = new Map(baseline.map((item) => [item.id, item]));
  const next = new Map(comparison.map((item) => [item.id, item]));
  const direct: DirectChange[] = [];
  const reverse = new Map<string, Set<string>>();
  // Include both graphs. Removing a dependency may still affect handoff.
  for (const item of [...baseline, ...comparison]) {
    for (const upstream of item.needs ?? []) {
      const downstream = reverse.get(upstream) ?? new Set<string>();
      downstream.add(item.id);
      reverse.set(upstream, downstream);
    }
  }
  for (const id of new Set([...prior.keys(), ...next.keys()])) {
    const previous = prior.get(id),
      current = next.get(id);
    const item = current ?? previous!;
    const fields = previous && current ? changedFields(previous, current) : [];
    if (!previous || !current || fields.length)
      direct.push({
        id,
        name: item.text,
        action: !previous ? "Added" : !current ? "Removed" : "Changed",
        fields,
        excluded: item.category === "Exclusions" || item.status === "Rejected",
      });
  }
  const changed = new Set(direct.map((item) => item.id));
  const affected = new Map<
    string,
    { id: string; name: string; causes: string[] }
  >();
  for (const root of direct) {
    const seen = new Set([root.id]),
      pending = [root.id];
    for (let index = 0; index < pending.length; index++) {
      for (const id of reverse.get(pending[index]) ?? []) {
        if (seen.has(id)) continue;
        seen.add(id);
        pending.push(id);
        const item = next.get(id);
        if (
          !item ||
          changed.has(id) ||
          item.status === "Rejected" ||
          item.category === "Exclusions"
        )
          continue;
        const entry = affected.get(id) ?? { id, name: item.text, causes: [] };
        entry.causes.push(root.name);
        affected.set(id, entry);
      }
    }
  }
  return { direct, affected: [...affected.values()] };
}
