"use client";
import { useEffect, useState } from "react";
import { z } from "zod";
import { LiveVoice } from "../live-voice";
import { interviewCall } from "./client";
export default function Interview() {
  const [qs, Q] = useState<string[]>([]),
    [answers, A] = useState<(string | null)[]>([]),
    [i, I] = useState(0),
    [msg, M] = useState("Opening invitation…"),
    [done, D] = useState(false),
    [token, setToken] = useState("");
  useEffect(() => {
    const token = location.hash.slice(1);
    setToken(token);
    interviewCall("open", { token })
      .then((d) => {
        const q = z.array(z.string()).parse(d.questions);
        Q(q);
        A(q.map(() => ""));
        M("");
      })
      .catch(() =>
        M(
          "This link is unavailable. Ask the project owner for a fresh invitation.",
        ),
      );
  }, []);
  return (
    <section className="page prose">
      <h1>Help clarify the project</h1>
      <p>
        Answer what you know. You can leave an answer open and review everything
        before sending. No account is needed for these questions.
      </p>
      <p role="status">{msg}</p>
      {!done && qs.length > 0 && (
        <>
          <progress max={qs.length} value={i} />
          <p>
            {i < qs.length
              ? "Question " + (i + 1) + " of " + qs.length
              : "Review your answers"}{" "}
            · Keep this tab open until you send your answers.
          </p>
          {i < qs.length ? (
            <>
              <label>
                {qs[i]}
                <textarea
                  value={answers[i] ?? ""}
                  maxLength={4000}
                  onChange={(e) =>
                    A(answers.map((x, j) => (j === i ? e.target.value : x)))
                  }
                />
              </label>
              {token && (
                <details>
                  <summary>Optional voice answer</summary>
                  <LiveVoice
                    key={i}
                    language="Automatic"
                    interviewToken={token}
                    interviewContext={qs[i]}
                    save={(text) =>
                      A(
                        answers.map((x, j) =>
                          i === j ? text.slice(0, 4000) : x,
                        ),
                      )
                    }
                  />
                </details>
              )}
              <button
                onClick={() => {
                  A(answers.map((x, j) => (j === i ? null : x)));
                  I(i + 1);
                }}
              >
                Leave unresolved
              </button>{" "}
              <button disabled={!answers[i]?.trim()} onClick={() => I(i + 1)}>
                Continue
              </button>
            </>
          ) : (
            <>
              {qs.map((q, j) => (
                <article key={q}>
                  <strong>{q}</strong>
                  <pre>{answers[j] ?? "To be confirmed"}</pre>
                  <button onClick={() => I(j)}>Edit answer</button>
                </article>
              ))}
              <p>
                Submission shares these answers with the project owner and
                developers. Submitted wording cannot be edited.
              </p>
              <button
                disabled={answers.some((x) => x !== null && !x.trim())}
                onClick={async () => {
                  try {
                    const d = await interviewCall("submit", {
                      token: location.hash.slice(1),
                      answers,
                    });
                    if (d.submitted !== true) throw Error();
                    D(true);
                    M("Submitted for developer review.");
                  } catch {
                    M(
                      "Submission could not be verified. Keep a copy and check with the owner.",
                    );
                  }
                }}
              >
                Submit for review
              </button>
            </>
          )}
          {i > 0 && <button onClick={() => I(i - 1)}>Back</button>}
        </>
      )}
    </section>
  );
}
