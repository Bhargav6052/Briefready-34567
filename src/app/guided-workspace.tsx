"use client";

import { useEffect, useRef, useState } from "react";
import { grounded, type AnalysisResult } from "../lib/intelligence";
import {
  analysisDraft,
  analysisRequest,
  analysisFingerprint,
  isBlockingQuestion,
  latestMatchingSnapshot,
} from "../lib/guided";
import { brief, categories, type Project, type Item } from "../lib/project";
import { briefDocument, downloadDocument } from "../lib/exports";
import type { Detail, Op } from "../lib/contracts";
import { Controls } from "./cloud";
import { Alignment } from "./alignment";
import { LiveVoice } from "./live-voice";
import { Communication } from "./communication";
import { VisualScope } from "./visualscope";
import { Verification } from "./verification";
import { ImpactReport } from "./impact-report";
import { scopeImpact } from "../lib/impact";

type Stage = "Describe" | "Clarify" | "Review";
const stages: Stage[] = ["Describe", "Clarify", "Review"];
type Props = {
  project: Project;
  detail?: Detail;
  busy: boolean;
  status: string;
  language?: string;
  save: (patch: Partial<Project>) => Promise<boolean>;
  apply: (op: Op, payload: object) => Promise<boolean>;
  advanced: (view: string) => string;
  exportBrief: (content: string) => void;
};

export function GuidedWorkspace({
  project,
  detail,
  busy,
  status,
  language = "Automatic",
  save,
  apply,
  advanced,
  exportBrief,
}: Props) {
  const [stage, setStage] = useState<Stage>(() => {
      const value = new URLSearchParams(location.search).get("stage");
      return stages.includes(value as Stage)
        ? (value as Stage)
        : detail?.role === "client"
          ? "Review"
          : "Describe";
    }),
    [generated, G] = useState<AnalysisResult>(),
    [notice, N] = useState(""),
    [analyzing, A] = useState(false),
    [retryAt, setRetryAt] = useState(0),
    [generatedFrom, setGeneratedFrom] = useState(""),
    [editing, setEditing] = useState<string>(),
    [activeRequirement, R] = useState<string>();
  const started = useRef(false),
    inFlight = useRef(false);
  const projectId = project.id;
  const staleAnalysis =
    !!generated && generatedFrom !== analysisFingerprint(project);
  function S(stage: Stage) {
    const url = new URL(location.href);
    url.searchParams.set("stage", stage);
    history.replaceState(history.state, "", url);
    setStage(stage);
  }
  const canEdit =
    !detail ||
    (!detail.archived && ["owner", "developer"].includes(detail.role));
  const canAnswer = canEdit || (detail?.role === "client" && !detail.archived);
  const stored = detail?.project || project;
  const match = latestMatchingSnapshot(stored);
  const approvalSide =
    detail?.role === "client"
      ? "client"
      : detail?.role === "owner" || detail?.role === "developer"
        ? "developer"
        : null;
  const approval = detail?.approvals.filter((a) => a.n === match) || [];
  const agreed =
    match >= 0 &&
    approval.some((a) => a.side === "client") &&
    approval.some((a) => a.side === "developer");
  const questions = project.questions
    .filter((q) => q.status === "Open" && !q.answer)
    .sort((a, b) => a.priority - b.priority);
  const current = project.items.filter((i) => i.status !== "Rejected");
  const issueCount = project.questions.filter(isBlockingQuestion).length;
  const critical = current.filter((i) => i.block);
  const last = stored.versions.at(-1);
  const meaningful = last
    ? scopeImpact(last.items, stored.items).direct.length > 0
    : false;
  const draft = project.notes || (stage !== "Review" ? generated?.brief : "");
  const agreementBlocked =
    issueCount > 0 ||
    critical.length > 0 ||
    !current.some(
      (i) => i.status === "Accepted" && i.category !== "Exclusions",
    );
  async function analyze(refresh = false) {
    if (inFlight.current || retryAt > Date.now()) return;
    if (generated && !refresh && !staleAnalysis) {
      S("Clarify");
      return;
    }
    inFlight.current = true;
    G(undefined);
    A(true);
    N("Reading the request and checking its wording…");
    try {
      const input = analysisRequest(project, language);
      const questions = input.questions;
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "BriefReady-Request-ID": crypto.randomUUID(),
        },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(65_000),
      });
      const raw = await response.json();
      if (!response.ok) {
        const waitSeconds = Number(response.headers.get("Retry-After"));
        if (waitSeconds > 0 && waitSeconds <= 86_400) {
          setRetryAt(Date.now() + waitSeconds * 1000);
        }
        throw Error(raw.error || "Could not analyze the request.");
      }
      const payload = Object.fromEntries(
        Object.entries(raw).filter(([key]) => key !== "_meta"),
      );
      G(grounded(payload, project.sources, questions));
      setGeneratedFrom(analysisFingerprint(project));
      S("Clarify");
      N("Draft ready to review.");
    } catch (e) {
      N(
        e instanceof Error
          ? e.message
          : "Analysis unavailable. You can still edit manually.",
      );
    } finally {
      A(false);
      inFlight.current = false;
    }
  }
  useEffect(() => {
    if (!retryAt) return;
    const timer = window.setTimeout(() => setRetryAt(0), retryAt - Date.now());
    return () => window.clearTimeout(timer);
  }, [retryAt]);
  useEffect(() => {
    if (started.current || !canEdit) return;
    started.current = true;
    const key = "briefready:analyze-once:" + projectId;
    if (sessionStorage.getItem(key) === "yes") {
      sessionStorage.removeItem(key);
      void analyze();
    }
  });
  function answer(q: Project["questions"][number], value?: string) {
    if (value && !value.trim()) return;
    return save({
      questions: project.questions.map((x) =>
        x === q
          ? {
              ...x,
              status: value ? "Answered" : "Skipped",
              ...(value ? { answer: value } : {}),
            }
          : x,
      ),
      sources: value ? [...project.sources, value] : project.sources,
    });
  }
  function updateRequirement(item: Item, patch: Partial<Item>) {
    return save({
      items: project.items.map((x) =>
        x.id === item.id
          ? { ...x, ...patch, client: false, developer: false }
          : x,
      ),
    });
  }
  const briefText = brief(project, !!detail);
  return (
    <div className="guided">
      <p className="muted">
        {(detail ? detail.role === "client" : project.mode === "Client")
          ? "Client workspace · answer questions and confirm your intent. Developer feasibility is reviewed separately."
          : "Developer workspace · review evidence, clarify scope and assess feasibility. Client intent is confirmed separately."}
      </p>
      <nav aria-label="Project stages" className="guided-stages">
        {stages.map((name) => (
          <button
            key={name}
            type="button"
            aria-current={stage === name ? "step" : undefined}
            aria-pressed={stage === name}
            onClick={() => S(name)}
          >
            {name === "Review" ? "Review and agree" : name}
          </button>
        ))}
      </nav>
      <p role="status">
        {busy
          ? "Saving changes…"
          : analyzing
            ? "Preparing the first draft…"
            : status}
      </p>
      {notice && !analyzing && <p role="status">{notice}</p>}
      <div className="guided-columns">
        <section aria-label={stage}>
          {stage === "Describe" && (
            <>
              <h2>Describe the project</h2>
              <pre>{project.sources[0]}</pre>
              {canEdit && (
                <>
                  <p>
                    Get an evidence-backed draft and a short set of questions.
                    This sends your saved sources to Google Gemini. Google may
                    use free-tier inputs to improve its products.
                  </p>
                  <button
                    disabled={analyzing || busy || retryAt > 0}
                    onClick={() => analyze()}
                  >
                    {generated ? "View suggested brief" : "Analyze request"}
                  </button>
                </>
              )}
              {canEdit && (
                <details>
                  <summary>Rename project</summary>
                  <form
                    key={project.name}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const name = String(
                        new FormData(e.currentTarget).get("name") || "",
                      ).trim();
                      if (name) void save({ name });
                    }}
                  >
                    <label>
                      Display name
                      <input
                        name="name"
                        required
                        maxLength={120}
                        defaultValue={project.name}
                      />
                    </label>
                    <p>This display name sits outside the agreement.</p>
                    <button disabled={busy}>Save name</button>
                  </form>
                </details>
              )}
              <button onClick={() => S("Clarify")}>
                Continue to clarification
              </button>
            </>
          )}
          {stage === "Clarify" && (
            <>
              <h2>Clarify what matters</h2>
              {generated && (
                <article>
                  <h3>Suggested brief</h3>
                  <p>{generated.brief}</p>
                  <p>
                    {generated.requirements.length} suggested requirements ·{" "}
                    {generated.questions.length} questions
                  </p>
                  {generated.questions[0] && (
                    <p>First question · {generated.questions[0].text}</p>
                  )}
                  <ul>
                    {generated.requirements.slice(0, 3).map((item, i) => (
                      <li key={i}>
                        {item.text}
                        <blockquote>{item.quote}</blockquote>
                      </li>
                    ))}
                  </ul>
                  {generated.missing.length > 0 && (
                    <details>
                      <summary>Decisions Gemini flagged</summary>
                      <ul>
                        {generated.missing.map((x, i) => (
                          <li key={i}>{x}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                  {canEdit && (
                    <button
                      disabled={busy || staleAnalysis}
                      onClick={async () => {
                        if (await save(analysisDraft(project, generated))) {
                          G(undefined);
                          N("Draft suggestions saved for review.");
                        }
                      }}
                    >
                      Add suggestions to draft
                    </button>
                  )}
                  {staleAnalysis && (
                    <p role="status">
                      The request or its answers changed. Analyze the latest
                      context before adding these suggestions.
                    </p>
                  )}
                </article>
              )}
              {!generated && !questions.length && (
                <p>
                  No open questions. You can keep editing or review the brief.
                </p>
              )}
              {questions.slice(0, 1).map((q) => (
                <article key={q.text}>
                  <h3>{q.text}</h3>
                  {q.priority === 1 && <small>Important decision</small>}
                  {canAnswer && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const value = new FormData(e.currentTarget).get(
                          "answer",
                        );
                        void answer(q, String(value || ""));
                      }}
                    >
                      <label>
                        Your answer
                        <textarea name="answer" required maxLength={4000} />
                      </label>
                      <button disabled={busy}>Save answer</button>{" "}
                      {q.priority !== 1 && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => answer(q)}
                        >
                          Skip for now
                        </button>
                      )}
                    </form>
                  )}
                </article>
              ))}
              {questions.length > 1 && (
                <details>
                  <summary>{questions.length - 1} more open questions</summary>
                  <ul>
                    {questions.slice(1).map((q) => (
                      <li key={q.text}>{q.text}</li>
                    ))}
                  </ul>
                </details>
              )}
              {canEdit && (
                <details>
                  <summary>Add a clarification question</summary>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = e.currentTarget,
                        f = new FormData(form),
                        text = String(f.get("question") || "").trim();
                      if (
                        !text ||
                        project.questions.some((q) => q.text === text)
                      ) {
                        N("Enter a new question.");
                        return;
                      }
                      if (
                        await save({
                          questions: [
                            ...project.questions,
                            {
                              text,
                              priority: Number(f.get("priority")),
                              status: "Open",
                            },
                          ],
                        })
                      ) {
                        form.reset();
                        N("Question added.");
                      }
                    }}
                  >
                    <label>
                      Question
                      <textarea name="question" required maxLength={1000} />
                    </label>
                    <label>
                      Priority
                      <select name="priority" defaultValue="2">
                        <option value="1">Important</option>
                        <option value="2">Optional</option>
                      </select>
                    </label>
                    <button disabled={busy}>Add question</button>
                  </form>
                </details>
              )}
              {canEdit && project.sources.length > 0 && (
                <>
                  <p className="muted">
                    Analyze latest answers sends your saved sources and answers
                    to Google Gemini. You can continue editing manually.
                  </p>
                  <button
                    disabled={busy || analyzing || retryAt > 0}
                    onClick={() => analyze(true)}
                  >
                    Analyze latest answers
                  </button>
                </>
              )}
              {project.questions.some(
                (q) =>
                  q.answer || q.status === "Skipped" || q.status === "Deferred",
              ) && (
                <details>
                  <summary>Answers and deferred decisions</summary>
                  {project.questions
                    .filter(
                      (q) =>
                        q.answer ||
                        q.status === "Skipped" ||
                        q.status === "Deferred",
                    )
                    .map((q) => (
                      <article key={q.text}>
                        <h3>{q.text}</h3>
                        <p>{q.answer || "To be confirmed"}</p>
                        {!q.answer && canEdit && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              save({
                                questions: project.questions.map((x) =>
                                  x === q ? { ...x, status: "Open" } : x,
                                ),
                              })
                            }
                          >
                            Reopen question
                          </button>
                        )}
                      </article>
                    ))}
                </details>
              )}
              {canAnswer && (
                <details>
                  <summary>Speak instead of typing</summary>
                  <LiveVoice
                    key={questions[0]?.text || "source"}
                    project={project}
                    language={language}
                    save={(text) => {
                      if (questions.length && canAnswer)
                        return void answer(questions[0], text);
                      if (canEdit)
                        void save({ sources: [...project.sources, text] });
                    }}
                  />
                </details>
              )}
              {detail && canEdit && (
                <details>
                  <summary>Invite a client or review their answers</summary>
                  <Controls
                    d={detail}
                    tab="Participants"
                    version={Math.max(0, match)}
                    apply={apply}
                  />
                </details>
              )}
              <button onClick={() => S("Review")}>Review the brief</button>
            </>
          )}
          {stage === "Review" && (
            <>
              <h2>Review and agree</h2>
              <p>
                {!detail
                  ? "Edit, copy, or export your brief whenever it’s useful."
                  : agreed
                    ? "Client and developer agreed on this version."
                    : match >= 0 && detail
                      ? "Ready for independent review."
                      : agreementBlocked
                        ? "Resolve the blockers below before requesting agreement."
                        : "Review the draft before asking for agreement."}
              </p>
              {detail && issueCount > 0 && (
                <p>
                  {issueCount} unanswered decision{issueCount === 1 ? "" : "s"}{" "}
                  still need attention.{" "}
                  <button onClick={() => S("Clarify")}>Review questions</button>
                </p>
              )}
              {critical.length > 0 && (
                <p>Blockers · {critical.map((i) => i.text).join(", ")}</p>
              )}
              {detail &&
                !current.some(
                  (i) => i.status === "Accepted" && i.category !== "Exclusions",
                ) && (
                  <p>
                    Keep at least one requirement before requesting agreement.
                  </p>
                )}
              {current.length > 0 && <h3>Requirements to review</h3>}
              {canEdit &&
                current.some((i) => i.status === "Proposed" && !i.block) && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      save({
                        items: project.items.map((i) =>
                          i.status === "Proposed" && !i.block
                            ? {
                                ...i,
                                status: "Accepted",
                                client: false,
                                developer: false,
                              }
                            : i,
                        ),
                      })
                    }
                  >
                    Keep clear suggestions in the draft
                  </button>
                )}
              {current.map((i) => (
                <article key={i.id}>
                  <h4>{i.text}</h4>
                  <p>
                    {i.block
                      ? "Needs clarification"
                      : i.status === "Accepted"
                        ? "In the draft"
                        : i.status === "Unclear"
                          ? "Unclear"
                          : "Suggested"}
                  </p>
                  <small>
                    {i.category} · Client intent{" "}
                    {i.client ? "confirmed" : "pending"} · Developer feasibility{" "}
                    {i.developer ? "approved" : "pending"}
                  </small>
                  {i.quote && (
                    <blockquote>
                      {i.quote}
                      <br />
                      <small>Source {i.source + 1} · exact quotation</small>
                    </blockquote>
                  )}
                  {!i.quote && (
                    <small>Manually authored · no source quotation</small>
                  )}
                  {canEdit && i.status !== "Accepted" && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        updateRequirement(i, {
                          status: "Accepted",
                          block: false,
                        })
                      }
                    >
                      Keep in draft
                    </button>
                  )}
                  {canEdit && (
                    <>
                      <button
                        disabled={busy}
                        onClick={() =>
                          setEditing(editing === i.id ? undefined : i.id)
                        }
                      >
                        Edit wording
                      </button>{" "}
                      <button
                        disabled={busy}
                        onClick={() =>
                          updateRequirement(i, { status: "Rejected" })
                        }
                      >
                        Leave out of scope
                      </button>
                    </>
                  )}
                  {canEdit && editing === i.id && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        const text = String(f.get("wording") || "").trim();
                        const category = String(f.get("category"));
                        if (
                          text &&
                          categories.includes(category) &&
                          (await updateRequirement(i, {
                            text,
                            category,
                            status: "Proposed",
                          }))
                        )
                          setEditing(undefined);
                      }}
                    >
                      <label>
                        Requirement wording
                        <textarea
                          name="wording"
                          defaultValue={i.text}
                          required
                          maxLength={1000}
                        />
                      </label>
                      <label>
                        Requirement category
                        <select name="category" defaultValue={i.category}>
                          {categories.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </label>
                      <p>
                        Wording and category changes require a fresh review.
                        Original evidence stays unchanged.
                      </p>
                      <button disabled={busy}>Save requirement</button>{" "}
                      <button
                        type="button"
                        onClick={() => setEditing(undefined)}
                      >
                        Cancel edit
                      </button>
                    </form>
                  )}
                  {detail && (
                    <>
                      <button
                        aria-expanded={activeRequirement === i.id}
                        onClick={() =>
                          R(activeRequirement === i.id ? undefined : i.id)
                        }
                      >
                        Agreement, criteria and responsibilities
                      </button>
                      {activeRequirement === i.id && (
                        <Alignment
                          key={i.id}
                          detail={detail}
                          tab="ReadyCheck"
                          initialRequirement={i.id}
                        />
                      )}
                    </>
                  )}
                </article>
              ))}
              {canEdit && (
                <details>
                  <summary>Add a requirement manually</summary>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = e.currentTarget,
                        f = new FormData(form);
                      const text = String(f.get("text") || "").trim(),
                        quote = String(f.get("quote") || "");
                      const source = Number(f.get("source")),
                        category = String(f.get("category"));
                      if (
                        !text ||
                        !categories.includes(category) ||
                        !project.sources[source] ||
                        (quote &&
                          (!quote.trim() ||
                            !project.sources[source].includes(quote)))
                      )
                        return N(
                          "Use an exact quotation from the selected source, or leave it empty for a manual proposal.",
                        );
                      if (
                        await save({
                          items: [
                            ...project.items,
                            {
                              id: crypto.randomUUID(),
                              text,
                              category,
                              source,
                              quote,
                              status: "Proposed",
                              client: false,
                              developer: false,
                              block: false,
                            },
                          ],
                        })
                      ) {
                        form.reset();
                        N("Requirement added for review.");
                      }
                    }}
                  >
                    <label>
                      New requirement
                      <textarea name="text" required maxLength={1000} />
                    </label>
                    <label>
                      Category
                      <select name="category" defaultValue="Features">
                        {categories.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Evidence source
                      <select name="source">
                        {project.sources.map((_, i) => (
                          <option key={i} value={i}>
                            Source {i + 1}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Exact quotation (optional)
                      <textarea name="quote" maxLength={1500} />
                    </label>
                    <p>
                      Unquoted wording is a manual proposal awaiting review.
                    </p>
                    <button disabled={busy}>Add requirement</button>
                  </form>
                </details>
              )}
              <details>
                <summary>
                  Deliverables checklist ·{" "}
                  {project.tasks.filter((t) => t.done).length} of{" "}
                  {project.tasks.length} complete
                </summary>
                <p>
                  Working checklist. These checks do not approve scope or
                  replace ReadyCheck evidence.
                </p>
                {project.tasks.map((task, index) => (
                  <label key={index}>
                    <input
                      type="checkbox"
                      checked={task.done}
                      disabled={busy || !canEdit}
                      onChange={(e) =>
                        save({
                          tasks: project.tasks.map((t, i) =>
                            i === index ? { ...t, done: e.target.checked } : t,
                          ),
                        })
                      }
                    />
                    {task.text}
                  </label>
                ))}
                {canEdit && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const text = String(
                        new FormData(form).get("task") || "",
                      ).trim();
                      if (
                        text &&
                        !project.tasks.some((t) => t.text === text) &&
                        (await save({
                          tasks: [...project.tasks, { text, done: false }],
                        }))
                      )
                        form.reset();
                    }}
                  >
                    <label>
                      Deliverable
                      <textarea name="task" required maxLength={1000} />
                    </label>
                    <button disabled={busy}>Add deliverable</button>
                  </form>
                )}
              </details>
              {canEdit && detail && match < 0 && (
                <button
                  disabled={
                    busy ||
                    agreementBlocked ||
                    current.some((i) => i.status !== "Accepted")
                  }
                  onClick={() =>
                    save({
                      versions: [
                        ...stored.versions,
                        {
                          items: stored.items,
                          notes: stored.notes,
                          date: new Date().toISOString(),
                        },
                      ],
                    })
                  }
                >
                  Prepare agreement
                </button>
              )}
              {detail &&
                match >= 0 &&
                approvalSide &&
                !approval.some((a) => a.side === approvalSide) && (
                  <button
                    disabled={busy || detail.archived}
                    onClick={() =>
                      apply("approve", { side: approvalSide, n: match })
                    }
                  >
                    {approvalSide === "client"
                      ? "Agree to the project scope"
                      : "Confirm the scope is feasible"}
                  </button>
                )}
              {detail && match >= 0 && (
                <p>
                  {approval.some((a) => a.side === "client")
                    ? "Client agreed"
                    : "Client agreement pending"}{" "}
                  ·{" "}
                  {approval.some((a) => a.side === "developer")
                    ? "Developer agreed"
                    : "Developer agreement pending"}
                </p>
              )}
              {detail && canEdit && (
                <details>
                  <summary>Share with a client</summary>
                  <Controls
                    d={detail}
                    tab="Participants"
                    version={Math.max(0, match)}
                    apply={apply}
                  />
                </details>
              )}
              {detail && (
                <details>
                  <summary>Handoff checks and evidence</summary>
                  <Verification detail={detail} />
                </details>
              )}
              {meaningful && last && (
                <details>
                  <summary>Review impact of scope changes</summary>
                  <ImpactReport baseline={last} comparison={stored} />
                </details>
              )}
              <div className="row">
                <button onClick={() => exportBrief(briefText)}>
                  Export brief
                </button>
                <button
                  onClick={() =>
                    downloadDocument(
                      briefDocument(project, !!detail),
                      "project-brief.html",
                      "text/html;charset=utf-8",
                    )
                  }
                >
                  Export printable document
                </button>
                <button
                  onClick={() =>
                    navigator.clipboard.writeText(briefText).then(
                      () => N("Brief copied."),
                      () =>
                        N("Clipboard unavailable. You can export the brief."),
                    )
                  }
                >
                  Copy brief
                </button>
              </div>
              <p className="muted">
                The printable document includes source quotations and pending
                decisions. Open it and use Print to save a PDF.
              </p>
            </>
          )}
        </section>
        <aside aria-label="Live brief">
          <h2>Live brief</h2>
          <p>
            {draft ||
              "Your brief will grow as you review the request and answer questions."}
          </p>
          {canEdit && (
            <details>
              <summary>Edit brief wording</summary>
              <form
                key={project.notes}
                onSubmit={(e) => {
                  e.preventDefault();
                  const notes = String(
                    new FormData(e.currentTarget).get("notes") || "",
                  );
                  void save({ notes });
                }}
              >
                <label>
                  Brief overview
                  <textarea
                    name="notes"
                    maxLength={100000}
                    defaultValue={project.notes || generated?.brief || ""}
                  />
                </label>
                <button disabled={busy}>Save overview</button>
              </form>
            </details>
          )}
          {!!current.length && (
            <ul>
              {current.map((i) => (
                <li key={i.id}>
                  {i.text}
                  {i.status !== "Accepted" && " · Suggested"}
                </li>
              ))}
            </ul>
          )}
          <details>
            <summary>Original sources</summary>
            {project.sources.map((source, i) => (
              <pre key={i}>{source}</pre>
            ))}
          </details>
          <VisualScope project={project} detail={detail} />
          <Communication project={project} />
          <details>
            <summary>History and advanced project tools</summary>
            <nav aria-label="Advanced project tools">
              {[
                "Requirements",
                "Discovery",
                "Participants",
                "ScopeLock",
                "Deliverables",
                "Brief",
                "ReadyCheck",
                "BriefVoice",
                "Project settings",
              ].map((v) => (
                <p key={v}>
                  <a href={advanced(v)}>
                    {v === "ScopeLock"
                      ? "Project history and scope versions"
                      : v}
                  </a>
                </p>
              ))}
            </nav>
          </details>
        </aside>
      </div>
    </div>
  );
}
