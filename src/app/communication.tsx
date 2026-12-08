"use client";
import { useState } from "react";
import type { Project } from "../lib/project";
export function Communication({ project }: { project: Project }) {
  const [mode, M] = useState("client"),
    [requirement, R] = useState(""),
    [reference, F] = useState(""),
    [text, T] = useState(""),
    [draft, D] = useState(""),
    [status, S] = useState(""),
    [busy, B] = useState(false);
  return (
    <details>
      <summary>Communication Bridge and VisualScope</summary>
      <p>
        Draft a translation, clarification or proposed visual flow. A draft
        never changes project scope. Enter only text you can share with Google
        Gemini.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const linked = project.items.find((i) => i.id === requirement);
          if (
            busy ||
            !confirm("Send this text to Google Gemini for a reviewable draft?")
          )
            return;
          B(true);
          S("Preparing suggestion…");
          D("");
          F(linked ? linked.text + " · " + linked.id : "");
          try {
            const r = await fetch("/api/communication", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                mode,
                text: linked
                  ? JSON.stringify({
                      requirement: linked.text,
                      evidence: linked.quote,
                      details: text,
                    })
                  : text,
                consent: true,
              }),
            });
            const body = await r.json();
            if (!r.ok) {
              S(body.error);
              return;
            }
            D(
              [body.draft, ...body.questions.map((q: string) => "• " + q)].join(
                "\n\n",
              ),
            );
            S("Review the draft before sharing.");
          } catch {
            S("Suggestion unavailable.");
          } finally {
            B(false);
          }
        }}
      >
        <label>
          Output
          <select value={mode} onChange={(e) => M(e.target.value)}>
            <option value="client">Explain to a client</option>
            <option value="developer">Clarify client feedback</option>
            <option value="visual">
              Propose wireframe, sitemap and journey
            </option>
          </select>
        </label>
        {mode === "visual" && (
          <label>
            Link proposal to a requirement
            <select value={requirement} onChange={(e) => R(e.target.value)}>
              <option value="">Choose requirement</option>
              {project.items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.text}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Source text
          <textarea
            required
            maxLength={3000}
            value={text}
            onChange={(e) => T(e.target.value)}
          />
        </label>
        <button
          disabled={
            busy ||
            (mode === "visual" &&
              !project.items.some((i) => i.id === requirement))
          }
        >
          Generate reviewable draft
        </button>
      </form>
      <p role="status">{status}</p>
      {draft && (
        <>
          <label>
            {reference ? "Draft for " + reference : "Draft"}
            <textarea value={draft} onChange={(e) => D(e.target.value)} />
          </label>
          <button
            onClick={() =>
              navigator.clipboard.writeText(draft).then(
                () => S("Draft copied."),
                () => S("Select and copy the draft manually."),
              )
            }
          >
            Copy draft
          </button>
        </>
      )}
    </details>
  );
}
