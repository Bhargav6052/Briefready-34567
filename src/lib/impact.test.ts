import { expect, it } from "vitest";
import { scopeImpact } from "./impact";
import type { Item } from "./project";

function item(id: string, needs: string[] = []): Item {
  return {
    id,
    text: id,
    needs,
    category: "Features",
    source: 0,
    quote: "evidence",
    status: "Accepted",
    block: false,
    client: false,
    developer: false,
  };
}

it("traces removed dependencies through cycles without duplicating affected rows", () => {
  const base = [
    item("removed", ["indirect"]),
    item("direct", ["removed"]),
    item("indirect", ["direct"]),
    item("excluded", ["direct"]),
  ];
  base[3].category = "Exclusions";
  const result = scopeImpact(base, base.slice(1));
  expect(result.direct).toEqual([
    {
      id: "removed",
      name: "removed",
      action: "Removed",
      fields: [],
      excluded: false,
    },
  ]);
  expect(result.affected.map((x) => [x.id, x.causes])).toEqual([
    ["direct", ["removed"]],
    ["indirect", ["removed"]],
  ]);
});
it("retains baseline links when a dependency is removed and ignores transient approvals", () => {
  const base = [
    item("catalogue"),
    item("search", ["catalogue"]),
    item("results", ["search"]),
  ];
  const next = [
    { ...base[0], client: true, developer: true },
    { ...base[1], needs: [] },
    base[2],
  ];
  const report = scopeImpact(base, next);
  expect(report.direct.map((x) => [x.id, x.fields])).toEqual([
    ["search", ["dependencies"]],
  ]);
  expect(report.affected.map((x) => x.id)).toEqual(["results"]);
});
