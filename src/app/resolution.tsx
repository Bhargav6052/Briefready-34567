"use client";
import { useEffect, useState } from "react";
import { z } from "zod";
import { auth } from "./cloud";
import type { Detail } from "../lib/contracts";
import { alignmentReport } from "../lib/alignment-report";

type Statement = { id: string; body: string };
const contract = z.object({
  clientStatement: z.uuid().nullable(),
  developerStatement: z.uuid().nullable(),
  resolutions: z.array(
    z.object({
      id: z.uuid(),
      wording: z.string(),
      client_statement: z.uuid(),
      developer_statement: z.uuid(),
      confirmations: z.array(
        z.object({ side: z.enum(["client", "developer"]), actor: z.uuid() }),
      ),
    }),
  ),
});
async function request(op: string, b: object) {
  const session = (await auth?.getSession())?.data.session;
  if (!session) throw Error();
  const res = await fetch(
    process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/br_resolve_alignment",
    {
      method: "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "",
        Authorization: "Bearer " + session.access_token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ op, b }),
      signal: AbortSignal.timeout(12000),
      cache: "no-store",
    },
  );
  if (!res.ok) throw Error();
  return contract.parse(await res.json());
}
export function Resolution({
  detail: d,
  requirement,
  client,
  developer,
  assigned,
}: {
  detail: Detail;
  requirement: string;
  client?: Statement;
  developer?: Statement;
  assigned: boolean;
}) {
  const [data, D] = useState<z.infer<typeof contract>>(),
    [message, M] = useState(""),
    [busy, B] = useState(false);
  const id = d.project.id,
    c = client?.id,
    v = developer?.id;
  useEffect(() => {
    let active = true;
    request("list", { id, requirement })
      .then((r) => {
        if (active) D(r);
      })
      .catch(() => {
        if (active) M("Could not open alignment decisions.");
      });
    return () => {
      active = false;
    };
  }, [id, requirement, c, v]);
  const side =
    d.role === "client"
      ? "client"
      : ["owner", "developer"].includes(d.role)
        ? "developer"
        : null;
  const current = data?.resolutions.find(
    (r) => r.client_statement === c && r.developer_statement === v,
  );
  const resolved =
    current?.confirmations.some((x) => x.side === "client") &&
    current?.confirmations.some((x) => x.side === "developer");
  const report = alignmentReport(
    d.project,
    requirement,
    client?.body,
    developer?.body,
    assigned,
  );
  async function apply(op: string, fields: object) {
    if (busy) return;
    B(true);
    try {
      D(await request(op, { id, requirement, ...fields }));
      M(
        op === "confirm"
          ? "Confirmation recorded."
          : "Resolution proposed for both parties to review.",
      );
    } catch {
      M(
        "Could not record this action. Refresh to check the latest statements and proposal.",
      );
    } finally {
      B(false);
    }
  }
  return (
    <section>
      <h4>Alignment report</h4>
      {report
        .filter(
          (f) =>
            !resolved ||
            !["Different wording", "Possible scope conflict"].includes(f.label),
        )
        .map((f) => (
          <article key={f.label}>
            <strong>{f.label}</strong>
            {f.evidence.map((e, i) => (
              <blockquote key={i}>{e}</blockquote>
            ))}
            <p>{f.question}</p>
            <button
              onClick={() =>
                navigator.clipboard.writeText(f.question).then(
                  () => M("Question copied."),
                  () => M("Select and copy the question."),
                )
              }
            >
              Copy clarification question
            </button>
          </article>
        ))}
      <h4>Proposed agreement</h4>
      {current && (
        <>
          <blockquote>{current.wording}</blockquote>
          <p>
            {resolved
              ? "Client and developer confirmed this wording. Save any scope change separately in ScopeLock."
              : current.confirmations.length === 0
                ? "Awaiting both confirmations."
                : "Awaiting the other party."}
          </p>
          {side &&
            !d.archived &&
            !current.confirmations.some((x) => x.side === side) && (
              <button
                disabled={busy}
                onClick={() => {
                  if (
                    confirm("Confirm this exact wording as the " + side + "?")
                  )
                    void apply("confirm", { resolution: current.id });
                }}
              >
                Confirm agreement as {side}
              </button>
            )}
        </>
      )}
      {c && v && side && !d.archived && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form);
            void apply("propose", {
              wording: String(f.get("wording") || "").trim(),
              clientStatement: c,
              developerStatement: v,
            });
          }}
        >
          <label>
            Proposed resolution
            <textarea name="wording" required maxLength={4000} />
          </label>
          <button disabled={busy}>Propose agreement</button>
        </form>
      )}
      {!!data?.resolutions.some((r) => r.id !== current?.id) && (
        <details>
          <summary>Earlier agreement proposals</summary>
          {data.resolutions
            .filter((r) => r.id !== current?.id)
            .map((r) => (
              <p key={r.id}>
                {r.wording} · {r.confirmations.length} recorded confirmations
              </p>
            ))}
        </details>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
