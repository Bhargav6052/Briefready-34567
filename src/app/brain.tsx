"use client";
import { useState } from "react";
import { z } from "zod";
import { analysis, grounded } from "../lib/intelligence";
import type { Project } from "../lib/project";
export function Brain({
  p,
  save,
}: {
  p: Project;
  save: (v: Partial<Project>) => unknown;
}) {
  const [a, A] = useState<z.infer<typeof analysis>>(),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  return (
    <article>
      <h3>Analyze the original request</h3>
      <details open>
        <summary>Original wording</summary>
        <pre>{p.sources[0]}</pre>
      </details>
      <p>
        Analysis sends all saved sources, answers and question wording to Google
        Gemini. Free-tier inputs may be used to improve Google products. Remove
        sensitive information first. Manual editing works without sharing.
      </p>
      <button
        disabled={busy}
        onClick={async () => {
          if (
            !confirm(
              "Send this project’s sources and questions to Gemini for this analysis?",
            )
          )
            return;
          B(true);
          A(undefined);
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
                }),
              }),
              data = await r.json();
            if (!r.ok) {
              M(data.error);
              return;
            }
            A(grounded(data, p.sources, questions));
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
      {a && (
        <>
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
          {a.missing.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <h3>Recommendations outside agreed scope</h3>
          {a.recommendations.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <h3>Proposed deliverables</h3>
          {a.deliverables.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <h3>Clarify next</h3>
          {a.questions.map((q) => (
            <p key={q.text}>
              {q.priority} · {q.text}
            </p>
          ))}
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
                  a.brief,
                  "Missing decisions",
                  ...a.missing,
                  "Recommendations outside scope",
                  ...a.recommendations,
                ].join("\n"),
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
                    .filter((q) => !p.questions.some((i) => i.text === q.text))
                    .map((q) => ({ ...q, status: "Open" })),
                ],
              })
            }
          >
            Append reviewed suggestions to draft
          </button>
        </>
      )}
    </article>
  );
}
