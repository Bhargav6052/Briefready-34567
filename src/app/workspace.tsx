"use client";
import { useState, useEffect, lazy, Suspense, type FormEvent } from "react";
import {
  transaction,
  brief,
  categories,
  changes,
  type Data,
  type Project,
  type Item,
} from "../lib/project";
const Voice = lazy(() => import("./voice"));
const modes = ["Client", "Developer"],
  tabs = [
    "Overview",
    "Discovery",
    "BriefBrain",
    "Requirements",
    "BriefVoice",
    "Brief",
    "Deliverables",
    "ScopeLock",
    "ReadyCheck",
    "Participants",
    "Project settings",
  ];
export function Languages({
  value,
  change,
}: {
  value: string;
  change: (s: string) => void;
}) {
  return (
    <label>
      Preferred conversation language (planned)
      <select value={value} onChange={(e) => change(e.target.value)}>
        {[
          "Automatic",
          "English",
          "Hindi",
          "Telugu",
          "Tamil",
          "Hinglish",
          "Telugu-English",
        ].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
function download(text: string, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function form(fn: (v: (k: string) => string) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    fn((k) => String(f.get(k) ?? ""));
  };
}
function link(id: string, t = tabs[0]) {
  return "/workspace?id=" + id + "&view=" + encodeURIComponent(t);
}
function lines(items: Item[]) {
  return items.map((x) => (
    <p key={x.id}>
      {x.category} · {x.text} — {x.status} · Intent{" "}
      {x.client ? "confirmed" : "pending"} · Feasibility{" "}
      {x.developer ? "approved" : "pending"}
      {x.block ? " · Blocker" : ""}
    </p>
  ));
}
export default function Workspace({ section }: { section: string }) {
  const [data, set] = useState<Data>(),
    [msg, say] = useState(""),
    [busy, lock] = useState(false),
    [version, V] = useState(0),
    [other, B] = useState(-1),
    [source, S] = useState(0),
    [filter, F] = useState("");
  useEffect(() => {
    transaction()
      .then(set)
      .catch(() =>
        say("Cannot open local storage. Allow site storage and reload."),
      );
  }, []);
  if (!data)
    return (
      <p className="page" role="status">
        {msg || "Opening local projects…"}
      </p>
    );
  const url = new URLSearchParams(location.search),
    p = data.projects.find((x) => x.id === url.get("id")),
    t = url.get("view") || tabs[0];
  async function save(next: Data, go?: string) {
    if (busy) return;
    lock(true);
    try {
      set(await transaction(next));
      say("Saved in this browser.");
      if (go) location.assign(go);
    } catch {
      say(
        "Could not save. Copy your edits, then reload to check for newer changes or storage limits.",
      );
    } finally {
      lock(false);
    }
  }
  const pref = (
    <Languages
      value={data.language}
      change={(language) => save({ ...data, language })}
    />
  );
  const notice = (
    <div className="notice" role="status">
      {busy ? "Saving…" : msg}
    </div>
  );
  const bar = (
    <div className="row">
      <Link href="/projects">My projects</Link> / Guest · This browser only{" "}
      <Link href="/settings">Settings</Link>
    </div>
  );
  if (section === "new")
    return (
      <section className="page prose">
        {bar}
        <h1>Start a project</h1>
        <form
          onSubmit={form((v) => {
            if (!v("name").trim() || !v("idea").trim())
              return say("Enter a title and a request.");
            const id = crypto.randomUUID();
            save(
              {
                ...data,
                projects: [
                  {
                    id,
                    name: v("name").trim(),
                    mode: v("mode"),
                    sources: [v("idea")],
                    items: [],
                    notes: "",
                    questions: [],
                    tasks: [],
                    versions: [],
                    date: new Date().toISOString(),
                  },
                  ...data.projects,
                ],
              },
              link(id),
            );
          })}
        >
          <label>
            My perspective
            <select name="mode" defaultValue={url.get("mode") || "Client"}>
              {modes.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Project name
            <input required maxLength={120} name="name" />
          </label>
          <label>
            What do you want to build?
            <textarea
              required
              name="idea"
              maxLength={32000}
              placeholder="Paste the original client message or describe your idea. This becomes your first source."
            />
          </label>
          <p>
            Text only. Local drafts are visible to anyone using this browser
            profile. No AI processing or uploads.
          </p>
          <button disabled={busy}>Create local project →</button>
          {notice}
        </form>
      </section>
    );
  if (section === "settings")
    return (
      <section className="page prose">
        {bar}
        <h1>Account settings</h1>
        <p>Guest mode. Account sync and invitations are unavailable.</p>
        {pref}
        <h2>Privacy and data</h2>
        <p>
          Microphone and external AI processing are off. Drafts remain here
          until removed or browser storage is cleared.
        </p>
        <button
          onClick={() =>
            download(JSON.stringify(data, null, 2), "briefready.json")
          }
        >
          Export local data
        </button>{" "}
        <button
          onClick={() =>
            confirm(
              "Erase all local projects, history and preferences permanently?",
            ) &&
            save({
              projects: [],
              revision: data.revision,
              language: "Automatic",
            })
          }
        >
          Erase local data
        </button>
        {notice}
      </section>
    );
  if (section === "projects")
    return (
      <section className="page">
        {bar}
        <h1>My projects</h1>
        <Link className="btn" href="/new">
          Start a project →
        </Link>
        {data.projects.length ? (
          <>
            <label>
              Find a project
              <input value={filter} onChange={(e) => F(e.target.value)} />
            </label>
            {data.projects
              .filter((x) =>
                x.name.toLowerCase().includes(filter.toLowerCase()),
              )
              .map((x) => (
                <article key={x.id}>
                  <a href={link(x.id)}>
                    <strong>{x.name} →</strong>
                  </a>
                  <p>
                    {x.mode} · {x.items.length} requirements ·{" "}
                    {x.versions.length} snapshots
                  </p>
                </article>
              ))}
          </>
        ) : (
          <p>No projects here yet. Start with a client message.</p>
        )}
      </section>
    );
  if (!p || !tabs.includes(t))
    return (
      <section className="page">
        Unavailable in this browser. <Link href="/projects">My projects</Link>
      </section>
    );
  const update = (patch: Partial<Project>, go?: string) =>
    save(
      {
        ...data,
        projects: data.projects.map((x) => (x === p ? { ...p, ...patch } : x)),
      },
      go,
    );
  const edit = (item: Item, patch: Partial<Item>) =>
    update({
      items: p.items.map((x) => (x === item ? { ...item, ...patch } : x)),
    });
  const active = p.items.filter((x) => x.status !== "Rejected"),
    missing = categories.filter(
      (c) =>
        !active.some(
          (x) => x.category === c && x.client && x.status === "Accepted",
        ),
    ),
    questions = p.questions.filter((q) => q.status === "Open"),
    a = p.versions[version],
    b = p.versions[other] ?? p;
  const evidence = (
    <aside>
      <small>Source evidence</small>
      {p.sources.map((s, i) => (
        <details key={i} open={i === 0}>
          <summary>{i ? "Answer " + i : "Original request"}</summary>
          <pre>{s}</pre>
        </details>
      ))}
    </aside>
  );
  const add = (
    <form
      onSubmit={form((v) => {
        const quote = v("quote");
        if (
          !v("text").trim() ||
          (quote && (!quote.trim() || !p.sources[source].includes(quote)))
        )
          return say(
            "Enter a requirement and check the exact quote against the selected source.",
          );
        update(
          {
            items: [
              ...p.items,
              {
                id: crypto.randomUUID(),
                text: v("text"),
                category: v("category"),
                quote,
                source,
                status: v("status"),
                client: false,
                developer: false,
                block: false,
              },
            ],
          },
          link(p.id, "Requirements"),
        );
      })}
    >
      <label>
        What should the project include or exclude?
        <input required name="text" maxLength={1000} />
      </label>
      <label>
        Category
        <select name="category">
          {categories.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Review state
        <select name="status">
          <option>Proposed</option>
          <option>Unclear</option>
        </select>
      </label>
      <label>
        Evidence source
        <select value={source} onChange={(e) => S(+e.target.value)}>
          {p.sources.map((_, i) => (
            <option key={i} value={i}>
              {i ? "Answer " + i : "Original request"}
            </option>
          ))}
        </select>
      </label>
      <label>
        Exact quotation (optional for manual notes)
        <textarea name="quote" />
      </label>
      <button>Add proposal</button>
    </form>
  );
  return (
    <section className="page work">
      {bar}
      <h1>{p.name}</h1>
      <div className="row">
        {modes.map((m) => (
          <button
            key={m}
            aria-pressed={p.mode === m}
            onClick={() => update({ mode: m })}
          >
            {m} view
          </button>
        ))}{" "}
        Local decisions are unverified.
      </div>
      <div className="desk">
        <nav aria-label="Project">
          {tabs.map((x) => (
            <a
              key={x}
              aria-current={x === t ? "page" : undefined}
              href={link(p.id, x)}
            >
              {x}
            </a>
          ))}
        </nav>
        <div>
          <h2>{t === "ScopeLock" ? "ScopeLock · Project history" : t}</h2>
          {notice}
          {t === "Overview" && (
            <div className="split">
              <div>
                <h3>
                  {p.mode === "Client"
                    ? "Your project idea"
                    : "Project summary"}
                </h3>
                <p>
                  {active.length} active requirements · {questions.length} open
                  questions · {p.tasks.filter((x) => x.done).length}/
                  {p.tasks.length} deliverables complete
                </p>
                <a className="btn" href={link(p.id, "Discovery")}>
                  Clarify the request →
                </a>
                {lines(active)}
                <p>
                  Next decisions ·{" "}
                  {missing.join(", ") || "Review outstanding blockers"}
                </p>
                <a href={link(p.id, "Brief")}>Open brief →</a>
              </div>
              {evidence}
            </div>
          )}
          {t === "Discovery" && (
            <>
              <p>
                Guide the conversation manually. Open questions appear in
                priority order.{" "}
                <a href={link(p.id, "BriefVoice")}>Voice options</a>
              </p>
              <form
                onSubmit={form((v) =>
                  v("q").trim()
                    ? update(
                        {
                          questions: [
                            ...p.questions,
                            {
                              text: v("q"),
                              priority: +v("priority"),
                              status: "Open",
                            },
                          ].sort((a, b) => a.priority - b.priority),
                        },
                        link(p.id, t),
                      )
                    : say("Enter a question."),
                )}
              >
                <label>
                  What needs clarification?
                  <input required name="q" />
                </label>
                <label>
                  Priority
                  <select name="priority">
                    <option value="1">High</option>
                    <option value="2">Normal</option>
                    <option value="3">Later</option>
                  </select>
                </label>
                <button>Add question</button>
              </form>
              <details>
                <summary>Question ideas for unconfirmed categories</summary>
                <p>
                  These prompts follow your checklist. Choose only those that
                  apply.
                </p>
                {missing.map((c) => {
                  const text =
                    c === "Objective"
                      ? "Who is this for and what should they be able to do?"
                      : c === "Acceptance criteria"
                        ? "How will we know the work is complete?"
                        : "What should we agree on for " +
                          c.toLowerCase() +
                          "?";
                  return p.questions.some((q) => q.text === text) ? null : (
                    <p key={c}>
                      <button
                        onClick={() =>
                          update({
                            questions: [
                              ...p.questions,
                              { text, priority: 2, status: "Open" },
                            ].sort((a, b) => a.priority - b.priority),
                          })
                        }
                      >
                        + {text}
                      </button>
                    </p>
                  );
                })}
              </details>
              <h3>Conversation history</h3>
              {!p.questions.length && (
                <p>No questions yet. Start with what success looks like.</p>
              )}
              {p.questions.map((q, i) => {
                const change = (status: string, answer?: string) =>
                  update({
                    questions: p.questions.map((x) =>
                      x === q ? { ...q, status, answer } : x,
                    ),
                    sources: answer ? [...p.sources, answer] : p.sources,
                  });
                return (
                  <article key={i}>
                    <strong>
                      {q === questions[0] ? "Next · " : ""}
                      {q.text}
                    </strong>
                    <p>
                      {q.status} · Priority {q.priority}
                    </p>
                    {q.answer ? (
                      <>
                        <pre>{q.answer}</pre>
                        <a href={link(p.id, "Requirements")}>
                          Review as evidence →
                        </a>
                      </>
                    ) : q.status === "Open" ? (
                      <>
                        <form
                          onSubmit={form((v) =>
                            v("answer").trim()
                              ? change("Answered", v("answer"))
                              : say("Enter an answer."),
                          )}
                        >
                          <label>
                            Your answer
                            <textarea
                              required
                              name="answer"
                              maxLength={32000}
                            />
                          </label>
                          <button>Save answer</button>
                        </form>
                        <button onClick={() => change("Deferred")}>
                          Defer
                        </button>{" "}
                        <button onClick={() => change("Skipped")}>Skip</button>
                      </>
                    ) : (
                      <button onClick={() => change("Open")}>Reopen</button>
                    )}
                  </article>
                );
              })}
            </>
          )}
          {["BriefBrain", "Requirements"].includes(t) && (
            <>
              <p>
                Manual review · AI analysis and automatic conflict detection are
                unavailable.{" "}
                <a href={link(p.id, "Discovery")}>Ask a question</a>
              </p>
              <div className="split">
                <div>
                  {add}
                  <h3>Review decisions</h3>
                  {p.items.map((x) => (
                    <article key={x.id}>
                      <small>
                        {x.category} · {x.status}
                      </small>
                      <h3>{x.text}</h3>
                      {x.quote ? (
                        <blockquote>
                          “{x.quote}” · Exact match,{" "}
                          {x.source ? "answer " + x.source : "original"}
                        </blockquote>
                      ) : (
                        "Manual note · No quotation"
                      )}
                      <p>
                        {x.client ? "Client confirmed" : "Intent pending"} ·{" "}
                        {x.developer ? "Feasible" : "Feasibility pending"}
                      </p>
                      {x.block && (
                        <p role="alert">
                          Possible contradiction or blocker. Resolve before
                          handoff.
                        </p>
                      )}
                      <div className="row">
                        {["Accepted", "Unclear", "Rejected"].map((status) => (
                          <button
                            key={status}
                            disabled={status === x.status}
                            aria-pressed={status === x.status}
                            onClick={() =>
                              edit(x, {
                                status,
                                client: false,
                                developer: false,
                              })
                            }
                          >
                            {status}
                          </button>
                        ))}
                        <button
                          disabled={x.status !== "Accepted"}
                          onClick={() =>
                            edit(
                              x,
                              p.mode === "Client"
                                ? { client: !x.client }
                                : { developer: !x.developer },
                            )
                          }
                        >
                          {p.mode === "Client"
                            ? x.client
                              ? "Withdraw confirmation"
                              : "Confirm intent"
                            : x.developer
                              ? "Withdraw feasibility"
                              : "Approve feasibility"}
                        </button>
                        <button onClick={() => edit(x, { block: !x.block })}>
                          {x.block
                            ? "Clear blocker"
                            : "Flag conflict / blocker"}
                        </button>
                        <button
                          onClick={() => {
                            const text = prompt(
                              "Revise wording and reset both decisions",
                              x.text,
                            );
                            if (text?.trim() && text !== x.text)
                              edit(x, {
                                text,
                                status: "Proposed",
                                client: false,
                                developer: false,
                              });
                          }}
                        >
                          Revise
                        </button>
                        <button
                          onClick={() =>
                            confirm(
                              "Remove from draft? Saved snapshots remain.",
                            ) &&
                            update({ items: p.items.filter((y) => y !== x) })
                          }
                        >
                          Remove
                        </button>
                      </div>
                    </article>
                  ))}
                  <p>Missing confirmation · {missing.join(", ") || "None"}</p>
                </div>
                {evidence}
              </div>
            </>
          )}
          {t === "BriefVoice" && (
            <Suspense fallback="Opening voice panel…">
              <Voice project={p}>{pref}</Voice>
            </Suspense>
          )}
          {t === "Brief" && (
            <>
              <form onSubmit={form((v) => update({ notes: v("notes") }))}>
                <label>
                  Shared overview and handoff notes
                  <textarea name="notes" defaultValue={p.notes} />
                </label>
                <button>Save notes</button>
              </form>
              <a href={link(p.id, "Requirements")}>Edit requirements →</a>
              <pre>{brief(p)}</pre>
              <div className="row">
                <button
                  onClick={() =>
                    navigator.clipboard.writeText(brief(p)).then(
                      () => say("Copied."),
                      () => say("Copy unavailable. Select the brief manually."),
                    )
                  }
                >
                  Copy
                </button>
                <button onClick={() => download(brief(p), "brief.txt")}>
                  Download
                </button>
                <button onClick={() => print()}>Print</button>
              </div>
            </>
          )}
          {t === "Deliverables" && (
            <>
              <form
                onSubmit={form((v) =>
                  v("task").trim()
                    ? update(
                        {
                          tasks: [...p.tasks, { text: v("task"), done: false }],
                        },
                        link(p.id, t),
                      )
                    : say("Name a deliverable."),
                )}
              >
                <label>
                  Deliverable
                  <input name="task" required />
                </label>
                <button>Add deliverable</button>
              </form>
              {p.tasks.map((x, i) => (
                <label key={i}>
                  <input
                    type="checkbox"
                    checked={x.done}
                    onChange={() =>
                      update({
                        tasks: p.tasks.map((y) =>
                          x === y ? { ...y, done: !y.done } : y,
                        ),
                      })
                    }
                  />
                  {x.text}
                </label>
              ))}
            </>
          )}
          {t === "ScopeLock" && (
            <>
              <p>
                Local snapshots preserve notes and requirements. Review changes
                and record each perspective in{" "}
                <a href={link(p.id, "Requirements")}>Requirements</a>. No
                verified signatures or server locks.
              </p>
              <button
                onClick={() =>
                  update({
                    versions: [
                      ...p.versions,
                      {
                        notes: p.notes,
                        items: p.items,
                        date: new Date().toISOString(),
                      },
                    ],
                  })
                }
              >
                Save snapshot
              </button>
              <h3>Decisions awaiting review</h3>
              {lines(
                active.filter((x) => x.block || !x.client || !x.developer),
              )}
              <a href={link(p.id, "Requirements")}>
                Accept or reject proposals and review conflicts →
              </a>
              {a && (
                <>
                  <div className="split">
                    {[a, b].map((v, i) => (
                      <article key={i}>
                        <label>
                          {i ? "Compare with" : "History"}
                          <select
                            value={i ? other : version}
                            onChange={(e) => (i ? B : V)(+e.target.value)}
                          >
                            {!!i && <option value="-1">Current draft</option>}
                            {p.versions.map((x, j) => (
                              <option key={j} value={j}>
                                v{j + 1} · {new Date(x.date).toLocaleString()}
                              </option>
                            ))}
                          </select>
                        </label>
                        <pre>{v.notes}</pre>
                        {lines(v.items)}
                      </article>
                    ))}
                  </div>
                  <h3>Changes</h3>
                  {a.notes !== b.notes && <p>Overview modified</p>}
                  <pre>
                    {changes(a.items, b.items).join("\n") ||
                      "No requirement differences"}
                  </pre>
                </>
              )}
            </>
          )}
          {t === "ReadyCheck" && (
            <>
              <p>
                Manual checklist. Categories show whether any accepted item has
                client confirmation. Applicability and overall readiness need
                human review.
              </p>
              <h3>Blockers and next actions</h3>
              {lines(active.filter((x) => x.block))}
              <p>
                {active.filter((x) => x.block).length
                  ? "Resolve flagged conflicts first."
                  : "No manually flagged blockers."}{" "}
                Review {p.questions.filter((q) => !q.answer).length} unanswered
                questions and {active.filter((x) => !x.developer).length}{" "}
                feasibility decisions.
              </p>
              <a href={link(p.id, "Discovery")}>Clarify missing decisions →</a>
              {categories.map((c) => (
                <article key={c}>
                  <strong>{c}</strong> ·{" "}
                  {missing.includes(c)
                    ? "To be confirmed"
                    : "Client input confirmed"}
                  {lines(active.filter((x) => x.category === c))}
                </article>
              ))}
            </>
          )}
          {t === "Participants" && (
            <p>
              Only this local browser profile has the draft. Switching views
              does not establish identity. Invitations, role permissions and
              collaboration require accounts and are unavailable.
            </p>
          )}
          {t === "Project settings" && (
            <>
              <form
                onSubmit={form((v) =>
                  v("name").trim()
                    ? update({ name: v("name") })
                    : say("Enter a name."),
                )}
              >
                <label>
                  Project name
                  <input
                    name="name"
                    required
                    maxLength={120}
                    defaultValue={p.name}
                  />
                </label>
                <button>Rename</button>
              </form>
              <button
                onClick={() =>
                  download(JSON.stringify(p, null, 2), "project.json")
                }
              >
                Export project
              </button>{" "}
              <button
                onClick={() =>
                  confirm(
                    "Permanently erase this project and its history here?",
                  ) &&
                  save(
                    { ...data, projects: data.projects.filter((x) => x !== p) },
                    "/projects",
                  )
                }
              >
                Delete project
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";
