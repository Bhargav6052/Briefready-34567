"use client";
import { GuidedWorkspace } from "./guided-workspace";
import { LiveVoice } from "./live-voice";
import { Communication } from "./communication";
import { VisualScope } from "./visualscope";
import { ImpactReport } from "./impact-report";
import { Verification } from "./verification";
import { Alignment } from "./alignment";
import { useState, useEffect, Suspense, type FormEvent } from "react";
import {
  transaction,
  brief,
  categories,
  changes,
  type Data,
  type Project,
  type Item,
} from "../lib/project";
import { Brain } from "./brain";
import { blockers, handover } from "../lib/intelligence";
import { call, Controls, watch } from "./cloud";
import {
  detail,
  exact,
  transfer,
  type Op,
  type Detail,
} from "../lib/contracts";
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
      Preferred conversation language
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
function link(id: string, t?: string) {
  return (
    "/workspace?" +
    (new URLSearchParams(location.search).get("cloud") === "1"
      ? "cloud=1&"
      : "") +
    "id=" +
    id +
    (t ? "&view=" + encodeURIComponent(t) : "")
  );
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
    [filter, F] = useState(""),
    [changedElsewhere, setChangedElsewhere] = useState(false),
    [criteriaRevision, refreshCriteria] = useState(0);
  const [cloud, C] = useState(false),
    [remote, D] = useState<Detail>(),
    [creation] = useState(() => crypto.randomUUID());
  useEffect(() => {
    const query = new URLSearchParams(location.search),
      online =
        ["workspace", "new"].includes(section) && query.get("cloud") === "1";
    C(online);
    if (!online) {
      transaction()
        .then(set)
        .catch(() =>
          say("Cannot open local storage. Allow site storage and reload."),
        );
      return;
    }
    const stop = watch();
    if (section === "new")
      call("account")
        .then(() => set({ projects: [], language: "Automatic", revision: 0 }))
        .catch((e) => say(e.message));
    else
      call("get", { id: query.get("id") })
        .then((x) => accept(detail.parse(x)))
        .catch((e) => say(e.message));
    return stop;
  }, [section]);
  useEffect(() => {
    if (!data || !["workspace", "projects"].includes(section)) return;
    let active = true,
      checking = false;
    const check = async () => {
      if (busy || checking || document.visibilityState === "hidden") return;
      checking = true;
      try {
        const revision =
          cloud && remote
            ? detail.parse(await call("get", { id: remote.project.id }))
                .revision
            : (await transaction()).revision;
        if (active && revision > data.revision) setChangedElsewhere(true);
      } catch {
        // Offline checks never replace local edits or claim a successful sync.
      } finally {
        checking = false;
      }
    };
    const timer = window.setInterval(() => void check(), 15000);
    window.addEventListener("focus", check);
    const channel =
      !cloud && typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("briefready-drafts")
        : undefined;
    if (channel) channel.onmessage = () => void check();
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", check);
      channel?.close();
    };
  }, [cloud, remote?.project.id, data, section, busy]);
  function accept(d: Detail) {
    D(d);
    const current = d.project;
    let n = -1;
    current.versions.forEach((v, i) => {
      if (
        v.notes === current.notes &&
        JSON.stringify(v.items) === JSON.stringify(current.items)
      )
        n = i;
    });
    const approved = (side: string) =>
      d.approvals.some((a) => a.n === n && a.side === side);
    set({
      projects: [
        {
          ...current,
          items: current.items.map((i) => ({
            ...i,
            client: i.status === "Accepted" && approved("client"),
            developer: i.status === "Accepted" && approved("developer"),
          })),
        },
      ],
      language: "Automatic",
      revision: d.revision,
    });
  }
  async function apply(op: Op, b: object, go?: string) {
    if (busy) return false;
    if (changedElsewhere && op !== "get") {
      say("Copy unsaved edits and load the latest changes before saving.");
      return false;
    }
    lock(true);
    try {
      const payload = {
        ...(remote ? { id: remote.project.id } : {}),
        ...([
          "save",
          "delete",
          "archive",
          "approve",
          "restore",
          "review",
          "decide",
        ].includes(op)
          ? { revision: remote?.revision }
          : {}),
        ...b,
      };
      if ("project" in payload && op === "save")
        payload.project = transfer(payload.project as Project);
      const result = await call(op, payload);
      if (op !== "delete") accept(detail.parse(result));
      say("Saved to your account.");
      if (go) location.assign(go);
      return true;
    } catch (e) {
      say(
        e instanceof Error ? e.message : "Save failed. Reload before retrying.",
      );
      return false;
    } finally {
      lock(false);
    }
  }
  if (!data)
    return (
      <p className="page" role="status">
        {msg || "Opening projects…"}{" "}
        {cloud && <Link href="/account">Open account</Link>}
      </p>
    );
  const url = new URLSearchParams(location.search),
    p = data.projects.find((x) => x.id === url.get("id")),
    t = url.get("view") || tabs[0];
  async function save(next: Data, go?: string) {
    if (cloud) {
      const project = next.projects[0];
      if (!project) return apply("delete", {}, "/account");
      return apply(remote ? "save" : "create", { id: project.id, project }, go);
    }
    if (busy || changedElsewhere) return false;
    lock(true);
    try {
      set(await transaction(next));
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("briefready-drafts");
        channel.postMessage("changed");
        channel.close();
      }
      say("Saved in this browser.");
      if (go) location.assign(go);
      return true;
    } catch (e) {
      say(
        e instanceof Error
          ? e.message
          : "Could not save. Copy your edits, then reload to check for newer changes or storage limits.",
      );
      return false;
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
    <>
      <div className="row">
        {cloud ? (
          <>
            <Link href="/account">Account projects</Link> · {remote?.role}{" "}
            {remote?.archived ? "· Archived" : ""}
          </>
        ) : (
          <>
            <Link href="/projects">My projects</Link> / Guest · This browser
            only <Link href="/settings">Settings</Link>{" "}
            <Link href="/account">Account projects</Link>
          </>
        )}
      </div>
      {changedElsewhere && (
        <aside className="sync-notice" role="status">
          <p>
            Newer changes are available. Copy any unsaved edits before loading
            them. Saving is paused to protect both versions.
          </p>
          <button onClick={() => location.reload()}>Load latest changes</button>
        </aside>
      )}
    </>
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
            const id = cloud ? creation : crypto.randomUUID();
            if (v("analyze") === "yes")
              sessionStorage.setItem("briefready:analyze-once:" + id, "yes");
            else sessionStorage.removeItem("briefready:analyze-once:" + id);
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
            {cloud
              ? "This request will be stored in your account."
              : "Text only. Local drafts are visible to anyone using this browser profile. Gemini runs only when you explicitly request analysis."}
          </p>
          <label>
            <input
              type="checkbox"
              name="analyze"
              value="yes"
              aria-describedby="analysis-privacy"
            />{" "}
            Analyze this request with Google Gemini after saving
          </label>
          <p id="analysis-privacy">
            Google may use free-tier inputs to improve its products. Share only
            material you have permission to send.
          </p>
          <button disabled={busy}>
            Create {cloud ? "cloud" : "local"} project →
          </button>
          {notice}
        </form>
      </section>
    );
  if (section === "settings")
    return (
      <section className="page prose">
        {bar}
        <h1>Account settings</h1>
        <p>Guest mode. Open Account projects to copy a saved draft.</p>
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
  if (!url.has("view"))
    return (
      <section className="page work">
        {bar}
        <h1>{p.name}</h1>
        <GuidedWorkspace
          key={p.id}
          project={p}
          detail={remote}
          busy={busy || changedElsewhere}
          status={msg}
          language={data.language}
          save={update}
          apply={apply}
          advanced={(view) => link(p.id, view)}
          exportBrief={(text) => download(text, "project-brief.txt")}
        />
      </section>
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
    b = p.versions[other] ?? remote?.project ?? p;
  function historyItems(items: Item[], index: number) {
    if (!remote) return items;
    if (index < 0) return p!.items;
    return items.map((i) => ({
      ...i,
      client:
        i.status === "Accepted" &&
        remote.approvals.some((x) => x.n === index && x.side === "client"),
      developer:
        i.status === "Accepted" &&
        remote.approvals.some((x) => x.n === index && x.side === "developer"),
    }));
  }
  const evidence = (
    <aside>
      <small>Source evidence</small>
      {p.sources.map((s, i) => (
        <details key={i} open={i === 0}>
          <summary>{i ? "Source " + (i + 1) : "Original request"}</summary>
          <pre>{s}</pre>
          {remote && (
            <small>
              Recorded by {remote.evidence.find((x) => x.n === i)?.actor}
            </small>
          )}
        </details>
      ))}
    </aside>
  );
  const add = (
    <form
      onSubmit={form((v) => {
        const quote = v("quote");
        if (!v("text").trim() || !exact(p.sources[source], quote))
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
              {i ? "Source " + (i + 1) : "Original request"}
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
  const nextAction = !active.length
    ? {
        tab: "BriefBrain",
        text: "Turn the original request into a first draft",
      }
    : questions.length
      ? { tab: "Discovery", text: "Resolve open clarification questions" }
      : active.some((x) => x.block || x.status !== "Accepted")
        ? {
            tab: "Requirements",
            text: "Review proposed requirements and blockers",
          }
        : !p.versions.length || active.some((x) => !x.client || !x.developer)
          ? {
              tab: "ScopeLock",
              text: "Review a scope snapshot and its decisions",
            }
          : { tab: "ReadyCheck", text: "Check the evidence before handoff" };
  return (
    <section className="page work">
      {bar}
      <h1>{p.name}</h1>
      <div className="row">
        {modes.map((m) => (
          <button
            key={m}
            aria-pressed={p.mode === m}
            onClick={() =>
              cloud
                ? set({ ...data, projects: [{ ...p, mode: m }] })
                : update({ mode: m })
            }
          >
            {m} view
          </button>
        ))}{" "}
        {cloud
          ? "Version approvals are recorded in ScopeLock."
          : "Local decisions are unverified."}
      </div>
      <p>
        <a href={link(p.id)}>Back to the guided workspace</a>
      </p>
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
          {remote && t !== "ReadyCheck" && (
            <Controls d={remote} tab={t} version={version} apply={apply} />
          )}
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
                <article className="project-next">
                  <h4>Next action</h4>
                  <p>{nextAction.text}</p>
                  <a className="btn" href={link(p.id, nextAction.tab)}>
                    Open {nextAction.tab} →
                  </a>
                </article>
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
                    sources:
                      answer && !q.answer ? [...p.sources, answer] : p.sources,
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
                        {remote && (
                          <small>
                            Recorded by{" "}
                            {
                              remote.responses.find(
                                (x) => x.question === q.text,
                              )?.actor
                            }
                          </small>
                        )}
                        {cloud && q.status !== "Resolved" && (
                          <button onClick={() => change("Resolved", q.answer)}>
                            Resolve
                          </button>
                        )}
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
              {t === "BriefBrain" && (
                <>
                  <Brain p={p} save={update} />
                  <Communication project={p} />
                  <VisualScope project={p} detail={remote} />
                </>
              )}
              {remote && <Alignment detail={remote} tab={t} />}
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
                          {x.source ? "source " + (x.source + 1) : "original"}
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
                            disabled={
                              status === x.status ||
                              (!!remote &&
                                !["owner", "developer"].includes(remote.role))
                            }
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
                        {cloud ? (
                          <label>
                            Depends on
                            <select
                              multiple
                              value={x.needs || []}
                              onChange={(e) =>
                                edit(x, {
                                  needs: Array.from(
                                    e.target.selectedOptions,
                                    (o) => o.value,
                                  ),
                                  status: "Proposed",
                                })
                              }
                            >
                              {p.items
                                .filter((y) => y.id !== x.id)
                                .map((y) => (
                                  <option key={y.id} value={y.id}>
                                    {y.text}
                                  </option>
                                ))}
                            </select>
                          </label>
                        ) : (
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
                        )}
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
              <LiveVoice
                project={p}
                language={data.language}
                save={(text) => update({ sources: [...p.sources, text] })}
                propose={(text) =>
                  update(
                    { sources: [...p.sources, text] },
                    link(p.id, "BriefBrain"),
                  )
                }
              />
              <a href={link(p.id, "Discovery")}>Continue in text</a>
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
              <pre>{brief(p, cloud)}</pre>
              <button onClick={() => download(handover(p), "development.md")}>
                Export development Markdown
              </button>
              <button
                onClick={() =>
                  navigator.clipboard.writeText(handover(p)).then(
                    () => say("Prompt copied."),
                    () => say("Clipboard unavailable."),
                  )
                }
              >
                Copy coding prompt
              </button>
              <div className="row">
                <button
                  onClick={() =>
                    navigator.clipboard.writeText(brief(p, cloud)).then(
                      () => say("Copied."),
                      () => say("Copy unavailable. Select the brief manually."),
                    )
                  }
                >
                  Copy
                </button>
                <button onClick={() => download(brief(p, cloud), "brief.txt")}>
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
              {remote && <Alignment detail={remote} tab={t} />}
              <p>
                Snapshots preserve notes and requirements. Review changes and
                record each perspective in{" "}
                <a href={link(p.id, "Requirements")}>Requirements</a>.{" "}
                {cloud
                  ? "Saved versions are immutable."
                  : "Local decisions have no verified signatures or server locks."}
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
                        {lines(historyItems(v.items, i ? other : version))}
                      </article>
                    ))}
                  </div>
                  <ImpactReport baseline={a} comparison={b} />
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
              {remote ? (
                <>
                  <Verification detail={remote} key={criteriaRevision} />
                  <Alignment
                    detail={remote}
                    tab={t}
                    onRecorded={() => refreshCriteria((n) => n + 1)}
                  />
                  <details>
                    <summary>Category review decisions</summary>
                    <Controls
                      d={remote}
                      tab={t}
                      version={version}
                      apply={apply}
                    />
                  </details>
                </>
              ) : (
                <>
                  <p>
                    Manual checklist. Categories show whether any accepted item
                    has client confirmation. Applicability and overall readiness
                    need human review.
                  </p>
                  <h3>
                    {blockers(p).length
                      ? "Not ready for handoff"
                      : "Recorded checks passed"}
                  </h3>
                  {blockers(p).map((x, i) => (
                    <p key={i}>{x}</p>
                  ))}
                </>
              )}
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
          {!cloud && t === "Participants" && (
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
                  download(
                    JSON.stringify(
                      remote ? { ...remote, token: undefined } : p,
                      null,
                      2,
                    ),
                    "project.json",
                  )
                }
              >
                Export project
              </button>{" "}
              <button
                disabled={!!remote && remote.role !== "owner"}
                onClick={() =>
                  confirm(
                    cloud
                      ? "Permanently delete the shared project, evidence and history for every member?"
                      : "Permanently erase this project and its history here?",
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
