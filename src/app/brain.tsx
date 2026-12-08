"use client";
import { useState } from "react";
import { z } from "zod";
import { PROJECT_CATEGORIES, type ProjectCategory } from "../lib/ai/prompts";
import { analysis, grounded } from "../lib/intelligence";
import type { Project } from "../lib/project";

interface AnalysisMeta {
  provider: string;
  model: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    source: "provider" | "estimated";
  };
  latencyMs: number;
  repaired: boolean;
  redactionCount: number;
}

export function Brain({
  p,
  save,
  language = "Automatic",
}: {
  p: Project;
  save: (v: Partial<Project>) => unknown;
  language?: string;
}) {
  const [a, A] = useState<z.infer<typeof analysis>>(),
    [meta, setMeta] = useState<AnalysisMeta>(),
    [category, setCategory] = useState<ProjectCategory | "">(""),
    [msg, M] = useState(""),
    [busy, B] = useState(false);

  return (
    <article>
      <h3>Analyze the original request</h3>
      <details open>
        <summary>Original wording</summary>
        <pre>{p.sources[0]}</pre>
      </details>
      <label>
        Project category (optional discovery guidance)
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as ProjectCategory | "")}
        >
          <option value="">Auto-detect from request</option>
          {PROJECT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <p>
        Analysis sends bounded project context (sources, answers, and question
        wording; common credential patterns redacted) to the configured primary
        provider (Google Gemini). Free-tier inputs may be reviewed by the
        provider under its terms. Manual editing works without sharing.
      </p>
      <button
        disabled={busy}
        onClick={async () => {
          if (
            !confirm(
              "Send this project’s bounded sources and questions to Gemini for this analysis?",
            )
          )
            return;
          B(true);
          A(undefined);
          setMeta(undefined);
          M("Checking the request against its sources…");
          try {
            const questions = p.questions.map((q) => q.text),
              r = await fetch("/api/analyze", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  consent: true,
                  sources: p.sources,
                  questions,
                  ...(category ? { projectCategory: category } : {}),
                  ...(language !== "Automatic" ? { language } : {}),
                  confirmedSummary: p.items
                    .filter((i) => i.status === "Accepted")
                    .map((i) => i.text)
                    .slice(0, 30),
                  unclearSummary: p.items
                    .filter((i) => i.status === "Unclear")
                    .map((i) => i.text)
                    .slice(0, 20),
                  rejectedSummary: p.items
                    .filter((i) => i.status === "Rejected")
                    .map((i) => i.text)
                    .slice(0, 20),
                  answeredQuestions: p.questions
                    .filter((q) => q.answer)
                    .map((q) => ({ text: q.text, answer: q.answer! }))
                    .slice(-30),
                  deferredOrSkipped: p.questions
                    .filter(
                      (q) => q.status === "Deferred" || q.status === "Skipped",
                    )
                    .map((q) => q.text)
                    .slice(-20),
                  approvedVersionCount: p.versions.length,
                }),
              }),
              raw = await r.json();
            if (!r.ok) {
              M(raw.error || "Analysis failed.");
              return;
            }
            const { _meta, ...payload } = raw as Record<string, unknown> & {
              _meta?: AnalysisMeta;
            };
            if (_meta) setMeta(_meta);
            A(grounded(payload, p.sources, questions));
            M(
              "Review these suggestions before adding them. No approvals have changed.",
            );
          } catch {
            M("Analysis unavailable. Your draft is unchanged.");
          } finally {
            B(false);
          }
        }}
      >
        Analyze with BriefBrain
      </button>
      <p role="status">{msg}</p>
      {meta && (
        <p>
          <small>
            {meta.provider} · {meta.model} · {meta.usage.inputTokens} in /{" "}
            {meta.usage.outputTokens} out ({meta.usage.source}) ·{" "}
            {(meta.latencyMs / 1000).toFixed(1)}s
            {meta.repaired ? " · repaired JSON" : ""}
            {meta.redactionCount > 0
              ? ` · ${meta.redactionCount} secret pattern(s) redacted`
              : ""}
          </small>
        </p>
      )}
      {a && (
        <>
          {(a.objective || a.targetUsers || a.projectCategory) && (
            <article>
              {a.projectCategory && (
                <p>
                  <strong>Category</strong> · {a.projectCategory}
                </p>
              )}
              {a.objective && (
                <p>
                  <strong>Objective</strong> · {a.objective}
                </p>
              )}
              {a.targetUsers && (
                <p>
                  <strong>Target users</strong> · {a.targetUsers}
                </p>
              )}
            </article>
          )}
          <label>
            Editable draft
            <textarea
              value={a.brief}
              onChange={(e) => A({ ...a, brief: e.target.value })}
            />
          </label>
          {(["Explicit", "Unclear", "Conflict"] as const).map((k) => (
            <section key={k}>
              <h3>
                {k === "Explicit"
                  ? "Confirmed in the wording · pending human review"
                  : k}
              </h3>
              {a.requirements
                .filter((x) => x.kind === k)
                .map((x, i) => (
                  <article key={i}>
                    {x.text}
                    <blockquote>
                      “{x.quote}” · Source {x.source + 1}
                    </blockquote>
                  </article>
                ))}
            </section>
          ))}
          <h3>Missing decisions</h3>
          {a.missing.length ? (
            a.missing.map((x) => <p key={x}>{x}</p>)
          ) : (
            <p>None flagged.</p>
          )}
          <h3>Recommendations outside agreed scope</h3>
          {a.recommendations.length ? (
            a.recommendations.map((x) => <p key={x}>{x}</p>)
          ) : (
            <p>None.</p>
          )}
          <h3>Proposed deliverables</h3>
          {a.deliverables.length ? (
            a.deliverables.map((x) => <p key={x}>{x}</p>)
          ) : (
            <p>None proposed.</p>
          )}
          {a.acceptanceCriteria && a.acceptanceCriteria.length > 0 && (
            <>
              <h3>Suggested acceptance criteria (awaiting confirmation)</h3>
              {a.acceptanceCriteria.map((x) => (
                <p key={x}>{x}</p>
              ))}
            </>
          )}
          <h3>Clarify next</h3>
          {a.questions.map((q) => (
            <article key={q.text}>
              <p>
                <strong>
                  Priority {q.priority} · {q.text}
                </strong>
              </p>
              {q.clientNote && <p>Why this matters: {q.clientNote}</p>}
              {q.developerNote && (
                <p>
                  <small>Developer context: {q.developerNote}</small>
                </p>
              )}
            </article>
          ))}
          <div className="row">
            <button
              onClick={() =>
                navigator.clipboard
                  .writeText(a.questions.map((q) => q.text).join("\n"))
                  .then(
                    () => M("Questions copied."),
                    () => M("Select the questions to copy manually."),
                  )
              }
            >
              Copy questions
            </button>
            <button
              onClick={() =>
                save({
                  notes: [
                    p.notes,
                    "BriefBrain draft · pending review",
                    a.objective ? `Objective: ${a.objective}` : "",
                    a.targetUsers ? `Target users: ${a.targetUsers}` : "",
                    a.brief,
                    "Missing decisions",
                    ...a.missing,
                    "Recommendations outside scope",
                    ...a.recommendations,
                  ]
                    .filter(Boolean)
                    .join("\n"),
                  items: [
                    ...p.items,
                    ...a.requirements
                      .filter(
                        (x) =>
                          !p.items.some(
                            (i) => i.text === x.text && i.quote === x.quote,
                          ),
                      )
                      .map(({ kind, ...x }) => ({
                        ...x,
                        id: crypto.randomUUID(),
                        status: kind === "Explicit" ? "Proposed" : "Unclear",
                        block: kind === "Conflict",
                        client: false,
                        developer: false,
                      })),
                    ...(a.acceptanceCriteria ?? [])
                      .filter(
                        (text) =>
                          !p.items.some(
                            (i) =>
                              i.category === "Acceptance criteria" &&
                              i.text === text,
                          ),
                      )
                      .map((text) => ({
                        id: crypto.randomUUID(),
                        text,
                        category: "Acceptance criteria",
                        source: 0,
                        quote: "",
                        manual: true,
                        status: "Proposed",
                        client: false,
                        developer: false,
                        block: false,
                      })),
                  ],
                  tasks: [
                    ...p.tasks,
                    ...a.deliverables
                      .filter((text) => !p.tasks.some((t) => t.text === text))
                      .map((text) => ({ text, done: false })),
                  ],
                  questions: [
                    ...p.questions,
                    ...a.questions
                      .filter(
                        (q) => !p.questions.some((i) => i.text === q.text),
                      )
                      .map((q) => ({
                        text: q.text,
                        priority: q.priority,
                        status: "Open",
                      })),
                  ],
                })
              }
            >
              Append reviewed suggestions to draft
            </button>
          </div>
        </>
      )}
    </article>
  );
}
