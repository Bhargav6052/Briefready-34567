"use client";
import { useEffect, useState } from "react";
import { z } from "zod";
import { auth } from "./cloud";
import type { Detail } from "../lib/contracts";
import { blockers } from "../lib/intelligence";

const check = z.object({
  id: z.number(),
  criterion: z.uuid(),
  outcome: z.enum(["Passed", "Failed"]),
  evidence: z.string(),
  actor: z.uuid(),
  checked_at: z.string(),
});
const contract = z.object({
  criteria: z.array(
    z.object({ criterion: z.uuid(), requirement: z.uuid(), body: z.string() }),
  ),
  checks: z.array(check),
  latest: z.array(check),
  newCriteria: z.number(),
});
async function request(op: string, body: object) {
  const session = (await auth?.getSession())?.data.session;
  if (!session) throw Error();
  const res = await fetch(
    process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/br_verification",
    {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "",
        Authorization: "Bearer " + session.access_token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ op, b: body }),
    },
  );
  if (!res.ok) throw Error();
  return contract.parse(await res.json());
}

export function Verification({ detail: d }: { detail: Detail }) {
  const p = d.project;
  let matching = -1;
  p.versions.forEach((v, i) => {
    if (
      v.notes === p.notes &&
      JSON.stringify(v.items) === JSON.stringify(p.items)
    )
      matching = i;
  });
  const [chosen, V] = useState<number | null>(null),
    [data, D] = useState<z.infer<typeof contract>>(),
    [message, M] = useState(""),
    [busy, B] = useState(false);
  const version = chosen ?? (matching >= 0 ? matching : p.versions.length - 1),
    id = p.id;
  useEffect(() => {
    if (version < 0) return;
    let active = true;
    request("list", { id, version })
      .then((x) => {
        if (active) D(x);
      })
      .catch(() => {
        if (active) M("Could not load version checks.");
      });
    return () => {
      active = false;
    };
  }, [id, version, d.revision]);
  if (version < 0)
    return (
      <article>
        <h3>Not ready for handoff</h3>
        <p>
          Record measurable criteria, then save a ScopeLock snapshot to start
          verification.
        </p>
      </article>
    );
  const snapshot = p.versions[version];
  const activeScope = snapshot.items.filter(
    (i) =>
      i.status === "Accepted" &&
      !["Exclusions", "Acceptance criteria"].includes(i.category),
  );
  const missing = activeScope.filter(
    (i) => !data?.criteria.some((c) => c.requirement === i.id),
  );
  const outstanding =
    data?.criteria.filter(
      (c) =>
        data.latest.find((x) => x.criterion === c.criterion)?.outcome !==
        "Passed",
    ) || [];
  const approval = d.approvals.filter((a) => a.n === version);
  const approved =
    approval.some((a) => a.side === "client") &&
    approval.some((a) => a.side === "developer") &&
    new Set(approval.map((a) => a.actor)).size >= 2;
  const issues = [
    ...(!data ? ["Version checks are unavailable or loading."] : []),
    ...(matching !== version
      ? ["The current draft needs a matching snapshot."]
      : []),
    ...(!approved
      ? ["Client intent and developer feasibility need separate approvals."]
      : []),
    ...(d.archived ? ["This project is archived."] : []),
    ...d.reviews
      .filter((r) => r.decision === "Blocked")
      .map((r) => "Blocked category · " + r.category),
    ...p.tasks
      .filter((t) => !t.done)
      .map((t) => "Open deliverable · " + t.text),
    ...(!activeScope.length ? ["No accepted deliverable scope to check."] : []),
    ...(data?.newCriteria
      ? ["New criteria need a fresh snapshot and review."]
      : []),
    ...missing.map((i) => "Missing frozen criterion · " + i.text),
    ...outstanding.map((c) => "Check outstanding · " + c.body),
    ...blockers({
      ...p,
      items: p.items.map((i) => ({
        ...i,
        client: approved,
        developer: approved,
      })),
    }).filter((x) => x !== "Acceptance criteria need both approvals"),
  ];
  return (
    <article>
      <h3>
        {issues.length
          ? "Not ready for handoff"
          : "Recorded handoff checks passed"}
      </h3>
      <label>
        Verification version
        <select
          value={version}
          disabled={busy}
          onChange={(e) => {
            D(undefined);
            M("");
            V(Number(e.target.value));
          }}
        >
          {p.versions.map((_, i) => (
            <option key={i} value={i}>
              Version {i + 1}
            </option>
          ))}
        </select>
      </label>
      <p>
        Each snapshot freezes the linked criteria. Record observations against
        that version. Checks remain in history after a retest.
      </p>
      {(missing.length > 0 || data?.newCriteria) && (
        <p>
          Add or review the linked criteria below, then{" "}
          <a href={"/workspace?cloud=1&id=" + id + "&view=ScopeLock"}>
            save a new ScopeLock snapshot
          </a>
          . The prior snapshot and its checks remain available.
        </p>
      )}
      <ul>
        {issues.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
      <p role="status">{message}</p>
      {data?.criteria.map((c) => {
        const result = data.latest.find((x) => x.criterion === c.criterion);
        return (
          <section key={c.criterion}>
            <h4>{snapshot.items.find((i) => i.id === c.requirement)?.text}</h4>
            <p>{c.body}</p>
            <p>
              {result
                ? result.outcome + " · " + result.evidence
                : "Awaiting verification"}
            </p>
            {result && (
              <small>
                {new Date(result.checked_at).toLocaleString()} · {result.actor}
              </small>
            )}
            {(d.role === "owner" || d.role === "developer") && !d.archived && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (busy) return;
                  const form = e.currentTarget,
                    values = new FormData(form);
                  B(true);
                  try {
                    D(
                      await request("record", {
                        id,
                        version,
                        criterion: c.criterion,
                        outcome: values.get("outcome"),
                        evidence: String(values.get("evidence") || "").trim(),
                      }),
                    );
                    form.reset();
                    M("Verification recorded.");
                  } catch {
                    M("Could not record this verification.");
                  } finally {
                    B(false);
                  }
                }}
              >
                <label>
                  Outcome
                  <select name="outcome">
                    <option>Passed</option>
                    <option>Failed</option>
                  </select>
                </label>
                <label>
                  Observed evidence
                  <textarea required maxLength={4000} name="evidence" />
                </label>
                <button disabled={busy}>Record verification</button>
              </form>
            )}
          </section>
        );
      })}
      {!!data?.checks.length && (
        <details>
          <summary>Recent verification history</summary>
          {data.checks.map((c) => (
            <p key={c.id}>
              {c.outcome} · {c.evidence} · {c.actor} ·{" "}
              {new Date(c.checked_at).toLocaleString()}
            </p>
          ))}
        </details>
      )}
    </article>
  );
}
