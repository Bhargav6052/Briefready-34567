"use client";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Resolution } from "./resolution";
import { auth } from "./cloud";
import type { Detail } from "../lib/contracts";

const kinds = [
  "client",
  "developer",
  "criterion",
  "decision",
  "responsibility",
  "estimate",
] as const;
type Kind = (typeof kinds)[number];
const labels: Record<Kind, string> = {
  client: "Client expectation",
  developer: "Developer interpretation",
  criterion: "Measurable acceptance criterion",
  decision: "Decision",
  responsibility: "Responsibility",
  estimate: "Developer time or cost estimate",
};
const list = z.object({
  rows: z.array(
    z.object({
      id: z.uuid(),
      requirement: z.uuid().nullable(),
      kind: z.enum(kinds),
      body: z.string(),
      actor: z.uuid(),
      assignee: z.uuid().nullable(),
      created_at: z.string(),
    }),
  ),
});
async function request(op: string, b: object) {
  const jwt = (await auth?.getSession())?.data.session?.access_token;
  if (!jwt) throw Error();
  const response = await fetch(
    process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/br_alignment",
    {
      method: "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "",
        Authorization: "Bearer " + jwt,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ op, b }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    },
  );
  if (!response.ok) throw Error();
  return list.parse(await response.json()).rows;
}
export function impacted(items: Detail["project"]["items"], id: string) {
  const visited = new Set([id]);
  for (let pass = 0; pass < items.length; pass++) {
    const before = visited.size;
    for (const item of items)
      if (item.needs?.some((x) => visited.has(x))) visited.add(item.id);
    if (before === visited.size) break;
  }
  return items.filter((i) => i.id !== id && visited.has(i.id));
}
export function Alignment({
  detail: d,
  tab,
  onRecorded,
  initialRequirement,
}: {
  detail: Detail;
  tab: string;
  onRecorded?: () => void;
  initialRequirement?: string;
}) {
  const [rows, R] = useState<z.infer<typeof list>["rows"]>([]),
    [msg, M] = useState("Opening records…"),
    [busy, B] = useState(false),
    [selected, S] = useState(initialRequirement || ""),
    [query, Q] = useState(""),
    [typeFilter, filterType] = useState("");
  const id = d.project.id,
    project = d.project;
  useEffect(() => {
    let active = true;
    request("list", { id })
      .then((x) => {
        if (active) {
          R(x);
          M("");
        }
      })
      .catch(() => {
        if (active) M("Alignment records unavailable.");
      });
    return () => {
      active = false;
    };
  }, [id]);
  const permitted: Kind[] =
    d.role === "owner"
      ? ["developer", "criterion", "decision", "responsibility"]
      : d.role === "developer"
        ? ["developer", "criterion", "decision", "estimate"]
        : d.role === "client"
          ? ["client", "decision"]
          : [];
  const [kind, K] = useState<Kind>(permitted[0] || "decision");
  const latest = (kind: Kind) =>
    rows.find((x) => x.requirement === selected && x.kind === kind);
  const client = latest("client"),
    developer = latest("developer");
  const selectedRequirement = project.items.find((x) => x.id === selected);
  const relevant = rows.filter(
    (x) =>
      (!selected || x.requirement === selected) &&
      (!typeFilter || x.kind === typeFilter) &&
      [x.body, labels[x.kind], x.assignee].some((v) =>
        v?.toLowerCase().includes(query.toLowerCase()),
      ),
  );
  const assignments = new Map<string, (typeof rows)[number]>();
  for (const entry of rows) {
    if (
      entry.kind !== "responsibility" ||
      (selected && entry.requirement !== selected)
    )
      continue;
    const key =
      (entry.requirement || "project") + "::" + entry.body.trim().toLowerCase();
    if (!assignments.has(key)) assignments.set(key, entry);
  }
  return (
    <details>
      <summary>
        {tab === "ScopeLock"
          ? "Decision ledger and scope impact"
          : tab === "ReadyCheck"
            ? "Acceptance criteria and responsibilities"
            : "Compare expectations and interpretations"}
      </summary>
      <p>
        Entries are timestamped and kept as history. Similar wording still needs
        human approval in ScopeLock.
      </p>
      <label>
        Requirement
        <select value={selected} onChange={(e) => S(e.target.value)}>
          <option value="">All requirements</option>
          {project.items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.text}
            </option>
          ))}
        </select>
      </label>
      {selectedRequirement && (
        <>
          <blockquote>
            {selectedRequirement.quote || "Manual requirement"}
          </blockquote>
          <p>Client expectation · {client?.body || "Awaiting client input"}</p>
          <p>
            Developer interpretation ·{" "}
            {developer?.body || "Awaiting developer input"}
          </p>
          <p>
            Dependent requirements ·{" "}
            {impacted(project.items, selected)
              .map((i) => i.text)
              .join(", ") || "None recorded"}
          </p>
        </>
      )}
      {selectedRequirement && (
        <Resolution
          key={selected}
          detail={d}
          requirement={selected}
          client={client}
          developer={developer}
          assigned={rows.some(
            (x) => x.kind === "responsibility" && x.requirement === selected,
          )}
        />
      )}
      {!!permitted.length && !d.archived && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form);
            if (busy) return;
            B(true);
            try {
              R(
                await request("add", {
                  id,
                  kind,
                  requirement: selected || null,
                  body: String(f.get("body") || "").trim(),
                  assignee: f.get("assignee") || null,
                }),
              );
              form.reset();
              M("Recorded.");
              onRecorded?.();
            } catch {
              M(
                "Could not record this entry. Check the requirement and project role.",
              );
            } finally {
              B(false);
            }
          }}
        >
          <label>
            Entry type
            <select value={kind} onChange={(e) => K(e.target.value as Kind)}>
              {permitted.map((k) => (
                <option key={k} value={k}>
                  {labels[k]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {kind === "criterion"
              ? "Describe the test, threshold and expected result"
              : labels[kind]}
            <textarea required maxLength={4000} name="body" />
          </label>
          {kind === "responsibility" && (
            <label>
              Assign to
              <select required name="assignee">
                <option value="">Choose an existing participant</option>
                {d.members.map((m) => (
                  <option key={m.uid} value={m.uid}>
                    {m.role} · {m.uid}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            disabled={
              busy ||
              (!selected && kind !== "decision" && kind !== "responsibility")
            }
          >
            Record entry
          </button>
        </form>
      )}
      <p role="status">{msg}</p>
      {tab === "ReadyCheck" && (
        <section>
          <h4>Current responsibilities</h4>
          <p>
            The latest matching assignment is shown here. Earlier assignments
            remain in the ledger.
          </p>
          {assignments.size ? (
            <ul>
              {[...assignments.values()].map((x) => (
                <li key={x.id}>
                  {x.requirement &&
                    project.items.find((i) => i.id === x.requirement)
                      ?.text}{" "}
                  · {x.body} ·{" "}
                  {d.members.find((m) => m.uid === x.assignee)?.role ||
                    "Former participant"}{" "}
                  {x.assignee}
                </li>
              ))}
            </ul>
          ) : (
            <p>No responsibilities recorded yet.</p>
          )}
        </section>
      )}
      <label>
        Filter entries
        <select value={typeFilter} onChange={(e) => filterType(e.target.value)}>
          <option value="">All entry types</option>
          {kinds.map((k) => (
            <option value={k} key={k}>
              {labels[k]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Search recent records
        <input value={query} onChange={(e) => Q(e.target.value)} />
      </label>
      {relevant.map((x) => (
        <article key={x.id}>
          <strong>{labels[x.kind]}</strong>
          <p>{x.body}</p>
          <small>
            {x.requirement &&
              (!project.items.some((i) => i.id === x.requirement)
                ? "Historical requirement · "
                : "")}
            {new Date(x.created_at).toLocaleString()} · {x.actor}
            {x.assignee && " · Assigned to " + x.assignee}
          </small>
        </article>
      ))}
    </details>
  );
}
