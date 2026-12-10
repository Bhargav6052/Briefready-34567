"use client";
import { useEffect, useState } from "react";
import { z } from "zod";
import { auth } from "./cloud";
import type { Detail } from "../lib/contracts";
import type { Project } from "../lib/project";
import {
  visualKinds,
  recordedDependencyGraph,
  recordedVisual,
  visualRequirements,
  visualKind,
  visualGraph,
  validateVisual,
  type VisualGraph,
  type VisualKind,
} from "../lib/visualscope";

const response = z.object({
  versions: z.array(
    z.object({
      id: z.uuid(),
      parent: z.uuid().nullable(),
      kind: visualKind,
      graph: visualGraph,
      created_at: z.string(),
      stale: z.array(z.uuid()),
      feedback: z.array(
        z.object({
          id: z.number(),
          kind: z.enum(["Comment", "Approved", "Rejected"]),
          body: z.string(),
          actor: z.uuid(),
        }),
      ),
    }),
  ),
});
type Version = z.infer<typeof response>["versions"][number];
async function request(op: string, b: object) {
  const session = (await auth?.getSession())?.data.session;
  if (!session) throw Error("Sign in to share visual proposals.");
  const r = await fetch(
    process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/br_visualscope",
    {
      method: "POST",
      cache: "no-store",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "",
        Authorization: "Bearer " + session.access_token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ op, b }),
      signal: AbortSignal.timeout(12000),
    },
  );
  if (!r.ok)
    throw Error(
      "Unable to record the visual change. Refresh to check current access and requirement links.",
    );
  return response.parse(await r.json()).versions;
}

export function VisualScope({
  project: p,
  detail: d,
}: {
  project: Project;
  detail?: Detail;
}) {
  const [kind, K] = useState<VisualKind>("Wireframe"),
    [selected, S] = useState<string[]>([]),
    [draft, D] = useState<VisualGraph>(),
    [history, H] = useState<Version[]>([]),
    [opened, V] = useState(""),
    [parent, P] = useState<string | null>(null),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  const version = history.find((v) => v.id === opened),
    graph = draft ?? version?.graph;
  const canEdit =
    !d || (!d.archived && ["owner", "developer"].includes(d.role));
  const canComment = !!d && !d.archived && d.role !== "reader";
  const canDecide =
    canComment && ["owner", "developer", "client"].includes(d.role);
  const choices = visualRequirements(p.items, !!d);
  const selectedChoices = choices.filter((i) => selected.includes(i.id));
  const itemName = (id: string) =>
    p.items.find((i) => i.id === id)?.text || "Historical requirement " + id;
  const id = p.id,
    remote = !!d;
  useEffect(() => {
    if (!remote) return;
    let active = true;
    request("list", { id })
      .then((result) => {
        if (active) H(result);
      })
      .catch(() => {
        if (active) M("Could not load visual proposal history.");
      });
    return () => {
      active = false;
    };
  }, [id, remote, d?.revision]);
  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    B(true);
    M("");
    try {
      await fn();
    } catch (e) {
      M(e instanceof Error ? e.message : "VisualScope is unavailable.");
    } finally {
      B(false);
    }
  };
  function exportGraph() {
    if (!graph) return;
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            { kind: draft ? kind : version?.kind, graph },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "visual-proposal.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  return (
    <details className="visualscope">
      <summary>VisualScope · visualize requirements</summary>
      <p>
        Build a reviewable diagram or low-fidelity wireframe from selected
        requirements. Visual feedback leaves approved scope unchanged.
      </p>
      {canEdit && (
        <>
          <label>
            Visual format
            <select
              value={kind}
              onChange={(e) => {
                K(visualKind.parse(e.target.value));
                P(null);
              }}
              disabled={!!draft || busy}
            >
              {visualKinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Source requirements
            <select
              multiple
              value={selected}
              onChange={(e) =>
                S(
                  Array.from(e.target.selectedOptions, (o) => o.value).slice(
                    0,
                    20,
                  ),
                )
              }
            >
              {choices.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.text}
                </option>
              ))}
            </select>
          </label>
          {!choices.length && (
            <p>
              Keep a clear requirement in the draft first. Shared projects also
              need client intent confirmation. Blockers and exclusions cannot
              generate a visual.
            </p>
          )}
          <button
            disabled={busy || !selectedChoices.length}
            onClick={() => {
              if (
                !confirm(
                  "Send the selected requirements and exact quotations to Google Gemini?",
                )
              )
                return;
              void run(async () => {
                const r = await fetch("/api/visualscope", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    consent: true,
                    kind,
                    requirements: choices
                      .filter((x) => selected.includes(x.id))
                      .map((x) => ({ id: x.id, text: x.text, quote: x.quote })),
                  }),
                  signal: AbortSignal.timeout(110000),
                });
                const value = await r.json();
                if (!r.ok) throw Error(value.error);
                D(validateVisual(value, new Set(selected)));
                P(null);
                M("Visual proposal generated. Review before sharing.");
              });
            }}
          >
            Generate visual proposal
          </button>{" "}
          <button
            disabled={busy || !selectedChoices.length}
            onClick={() =>
              run(async () => {
                D(recordedVisual(kind, selectedChoices));
                P(null);
                M(
                  "Local outline ready. Review the layout and add any missing relationships explicitly. No external AI request was made.",
                );
              })
            }
          >
            Build from confirmed requirements
          </button>{" "}
          <button
            disabled={busy || !selectedChoices.length}
            onClick={() => {
              D({
                title: "New " + kind.toLowerCase(),
                nodes: [
                  {
                    id: "start",
                    label: "First step",
                    description: "",
                    requirements: [selectedChoices[0].id],
                    blocks: [],
                  },
                ],
                edges: [],
              });
              P(null);
            }}
          >
            Start editable diagram
          </button>
          {kind === "Feature dependency" && (
            <button
              disabled={busy || !selected.length}
              onClick={() =>
                run(async () => {
                  const graph = recordedDependencyGraph(
                    choices.filter((i) => selected.includes(i.id)),
                  );
                  D(graph);
                  P(null);
                  M(
                    graph.edges.length
                      ? "Recorded dependencies loaded."
                      : "No dependency links are recorded between these requirements.",
                  );
                })
              }
            >
              Build from recorded links
            </button>
          )}
        </>
      )}
      {!!history.length && (
        <label>
          Saved visual version
          <select
            value={opened}
            disabled={busy}
            onChange={(e) => {
              V(e.target.value);
              D(undefined);
              P(null);
            }}
          >
            <option value="">Choose saved proposal</option>
            {history.map((v) => (
              <option key={v.id} value={v.id}>
                {v.kind} · {v.graph.title} ·{" "}
                {new Date(v.created_at).toLocaleString()}
              </option>
            ))}
          </select>
        </label>
      )}
      {!!version && !draft && (
        <>
          <p>
            {version.parent
              ? "Revision of an earlier proposal."
              : "Original visual proposal."}{" "}
            {version.feedback.filter((f) => f.kind === "Approved").length}{" "}
            approvals ·{" "}
            {version.feedback.filter((f) => f.kind === "Rejected").length}{" "}
            rejections
          </p>
          {!!version.stale.length && (
            <p role="alert">
              Review required. Changed requirements include{" "}
              {version.stale.map(itemName).join(", ")}.
            </p>
          )}
          {canEdit && (
            <button
              onClick={() => {
                D(version.graph);
                K(version.kind);
                P(version.id);
              }}
            >
              Edit as new version
            </button>
          )}
        </>
      )}
      {draft && (
        <>
          <label>
            Proposal title
            <input
              value={draft.title}
              maxLength={120}
              onChange={(e) => D({ ...draft, title: e.target.value })}
            />
          </label>
          {draft.nodes.map((n) => (
            <fieldset key={n.id}>
              <legend>{n.label}</legend>
              <label>
                Node label
                <input
                  maxLength={100}
                  value={n.label}
                  onChange={(e) =>
                    D({
                      ...draft,
                      nodes: draft.nodes.map((x) =>
                        x.id === n.id ? { ...x, label: e.target.value } : x,
                      ),
                    })
                  }
                />
              </label>
              <label>
                Node description
                <textarea
                  maxLength={500}
                  value={n.description}
                  onChange={(e) =>
                    D({
                      ...draft,
                      nodes: draft.nodes.map((x) =>
                        x.id === n.id
                          ? { ...x, description: e.target.value }
                          : x,
                      ),
                    })
                  }
                />
              </label>
              <label>
                Linked requirements
                <select
                  multiple
                  value={n.requirements}
                  onChange={(e) =>
                    D({
                      ...draft,
                      nodes: draft.nodes.map((x) =>
                        x.id === n.id
                          ? {
                              ...x,
                              requirements: Array.from(
                                e.target.selectedOptions,
                                (o) => o.value,
                              ).slice(0, 8),
                            }
                          : x,
                      ),
                    })
                  }
                >
                  {choices.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.text}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Wireframe regions, one per line
                <textarea
                  value={n.blocks.join("\n")}
                  onChange={(e) =>
                    D({
                      ...draft,
                      nodes: draft.nodes.map((x) =>
                        x.id === n.id
                          ? {
                              ...x,
                              blocks: e.target.value.split("\n").slice(0, 8),
                            }
                          : x,
                      ),
                    })
                  }
                />
              </label>
              <button
                disabled={draft.nodes.length === 1}
                onClick={() =>
                  D({
                    ...draft,
                    nodes: draft.nodes.filter((x) => x.id !== n.id),
                    edges: draft.edges.filter(
                      (x) => x.from !== n.id && x.to !== n.id,
                    ),
                  })
                }
              >
                Remove node
              </button>
            </fieldset>
          ))}
          <button
            disabled={
              draft.nodes.length >= 20 ||
              (!selected.length && !draft.nodes[0]?.requirements.length)
            }
            onClick={() =>
              D({
                ...draft,
                nodes: [
                  ...draft.nodes,
                  {
                    id: crypto.randomUUID().slice(0, 12),
                    label: "New step",
                    description: "",
                    requirements: [
                      selected[0] || draft.nodes[0].requirements[0],
                    ],
                    blocks: [],
                  },
                ],
              })
            }
          >
            Add node
          </button>
          {draft.edges.map((edge, i) => (
            <div className="row" key={i}>
              <label>
                From
                <select
                  value={edge.from}
                  onChange={(e) =>
                    D({
                      ...draft,
                      edges: draft.edges.map((x, j) =>
                        j === i ? { ...x, from: e.target.value } : x,
                      ),
                    })
                  }
                >
                  {draft.nodes.map((n) => (
                    <option value={n.id} key={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                To
                <select
                  value={edge.to}
                  onChange={(e) =>
                    D({
                      ...draft,
                      edges: draft.edges.map((x, j) =>
                        j === i ? { ...x, to: e.target.value } : x,
                      ),
                    })
                  }
                >
                  {draft.nodes.map((n) => (
                    <option value={n.id} key={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Connection label
                <input
                  value={edge.label}
                  maxLength={100}
                  onChange={(e) =>
                    D({
                      ...draft,
                      edges: draft.edges.map((x, j) =>
                        j === i ? { ...x, label: e.target.value } : x,
                      ),
                    })
                  }
                />
              </label>
              <button
                onClick={() =>
                  D({ ...draft, edges: draft.edges.filter((_, j) => j !== i) })
                }
              >
                Remove connection
              </button>
            </div>
          ))}
          <button
            disabled={draft.nodes.length < 2 || draft.edges.length >= 40}
            onClick={() =>
              D({
                ...draft,
                edges: [
                  ...draft.edges,
                  {
                    from: draft.nodes[0].id,
                    to: draft.nodes[1].id,
                    label: "Continues to",
                  },
                ],
              })
            }
          >
            Add connection
          </button>{" "}
          {remote ? (
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const clean = validateVisual(
                    {
                      ...draft,
                      nodes: draft.nodes.map((n) => ({
                        ...n,
                        blocks: n.blocks.filter((s) => s.trim()),
                      })),
                    },
                    new Set(choices.map((i) => i.id)),
                  );
                  const versions = await request("publish", {
                    id,
                    kind,
                    graph: clean,
                    parent,
                  });
                  H(versions);
                  V(versions[0].id);
                  D(undefined);
                  P(null);
                  M("Visual proposal version saved.");
                })
              }
            >
              Save visual version
            </button>
          ) : (
            <p>Export the proposal before leaving this guest workspace.</p>
          )}
        </>
      )}
      {graph && (
        <>
          <VisualGraphView
            graph={graph}
            itemName={itemName}
            stale={draft ? [] : version?.stale || []}
          />
          <button onClick={exportGraph}>Export visual JSON</button>
        </>
      )}
      {version && !draft && (
        <>
          {version.feedback.map((f) => (
            <article key={f.id}>
              <strong>{f.kind}</strong>
              <p>{f.body}</p>
              <small>{f.actor}</small>
            </article>
          ))}
          {canComment && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  body = new FormData(form).get("feedback");
                const kind =
                  (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                    "value",
                  ) || "Comment";
                void run(async () => {
                  H(
                    await request("feedback", {
                      id,
                      version: version.id,
                      kind,
                      body,
                    }),
                  );
                  form.reset();
                  M("Visual feedback recorded.");
                });
              }}
            >
              <label>
                Review note
                <textarea name="feedback" required maxLength={2000} />
              </label>
              <button disabled={busy} value="Comment">
                Comment on visual
              </button>{" "}
              {canDecide && !version.stale.length && (
                <>
                  <button disabled={busy} value="Approved">
                    Approve visual version
                  </button>{" "}
                  <button disabled={busy} value="Rejected">
                    Reject visual version
                  </button>
                </>
              )}
            </form>
          )}
        </>
      )}
      <p role="status">{busy ? "Working…" : msg}</p>
    </details>
  );
}

function VisualGraphView({
  graph,
  itemName,
  stale,
}: {
  graph: VisualGraph;
  itemName: (id: string) => string;
  stale: string[];
}) {
  const names = new Map(graph.nodes.map((n) => [n.id, n.label]));
  return (
    <section>
      <h3>{graph.title || "Untitled visual"}</h3>
      <div className="visual-canvas">
        {graph.nodes.map((n, i) => (
          <article key={n.id} className="visual-node">
            <h4>
              {i + 1}. {n.label}
            </h4>
            <p>{n.description}</p>
            {!!n.blocks.length && (
              <div className="visual-regions">
                {n.blocks.map((b, j) => (
                  <div key={j}>{b}</div>
                ))}
              </div>
            )}
            <ul>
              {n.requirements.map((r, j) => (
                <li key={r + j}>
                  {itemName(r)}
                  {stale.includes(r) && " · changed"}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      {!!graph.edges.length && (
        <ul className="visual-edges">
          {graph.edges.map((e, i) => (
            <li key={i}>
              {names.get(e.from)} → {names.get(e.to)} · {e.label}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
