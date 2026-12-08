"use client";
import { interviewCall } from "./interview/client";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { transaction, categories, type Project } from "../lib/project";
import {
  account,
  listing,
  detail,
  transfer,
  documentText,
  type Detail,
  type Op,
} from "../lib/contracts";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const auth =
  typeof window !== "undefined" && url && key?.startsWith("sb_publishable_")
    ? createClient(url, key, {
        auth: {
          flowType: "pkce",
          detectSessionInUrl: false,
          storageKey: "briefready-auth",
        },
      }).auth
    : null;
const error = (e: unknown) =>
  e instanceof Error && !(e instanceof z.ZodError)
    ? e.message
    : "Check your data and try again.";
export async function call(op: Op, body: object = {}) {
  const session = (await auth?.getSession())?.data.session;
  if (!session) throw Error("Sign in to open account projects.");
  const res = await fetch("/api/v1/" + op, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + session.access_token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(16000),
  });
  const data = await res.json();
  if (res.status === 401 && location.pathname !== "/sign-in")
    location.replace("/sign-in");
  if (!res.ok)
    throw Error(
      data.error || "Request failed. Reload to check the saved state.",
    );
  return data;
}
export function watch() {
  let uid: string | undefined;
  const sub = auth?.onAuthStateChange((event, s) => {
    if (event === "SIGNED_OUT" || (uid && uid !== s?.user.id))
      location.replace("/sign-in");
    uid = s?.user.id;
  }).data.subscription;
  const back = (e: PageTransitionEvent) => {
    if (e.persisted) location.reload();
  };
  window.addEventListener("pageshow", back);
  return () => {
    sub?.unsubscribe();
    window.removeEventListener("pageshow", back);
  };
}
const field = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const f = new FormData(e.currentTarget);
  return (k: string) => String(f.get(k) || "");
};
const unavailable =
  "Account services need a dedicated BriefReady connection. Guest projects remain available.";
let exchange: Promise<void> | undefined;
export function Account({ section }: { section: string }) {
  const [msg, say] = useState("Opening account…"),
    [busy, setBusy] = useState(false),
    [user, U] = useState<z.infer<typeof account>>(),
    [list, L] = useState<z.infer<typeof listing>>(),
    [local, G] = useState<Project[]>([]),
    [search, S] = useState(""),
    [page, P] = useState(0),
    [token, T] = useState(""),
    [ready, R] = useState(false);
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    say("Working…");
    try {
      await fn();
    } catch (e) {
      say(error(e));
    } finally {
      setBusy(false);
    }
  }
  async function load(q = "", n = 0) {
    L(listing.parse(await call("list", { search: q, page: n })));
    P(n);
    say("");
  }
  useEffect(() => {
    if (!auth) {
      say(unavailable);
      return;
    }
    R(true);
    const stop = section === "account" ? watch() : undefined;
    void run(async () => {
      const code = new URLSearchParams(location.search).get("code");
      if (code && !exchange) {
        history.replaceState(history.state, "", location.pathname);
        exchange = auth!.exchangeCodeForSession(code).then(({ error }) => {
          if (error)
            throw Error(
              "Link expired or opened in another browser. Request a new link.",
            );
        });
      }
      if (exchange) await exchange;
      if (section === "account") {
        const invite = location.hash.slice(1);
        if (/^[a-f0-9]{64}$/.test(invite)) {
          sessionStorage.setItem("invite", invite);
          history.replaceState(history.state, "", "/account");
        }
        T(sessionStorage.getItem("invite") || "");
        U(account.parse(await call("account")));
        await load();
        G((await transaction().catch(() => ({ projects: [] }))).projects);
      } else say("");
    });
    return stop;
  }, [section]);
  const status = <p role="status">{msg}</p>;
  if (!ready)
    return (
      <>
        {status}
        <Link href="/projects">Guest projects</Link>
      </>
    );
  if (section !== "account") {
    const reset = section === "reset",
      recover = section === "recover",
      register = section === "register";
    return (
      <>
        {status}
        <form
          onSubmit={(e) => {
            const v = field(e);
            void run(async () => {
              const email = v("email"),
                password = v("password"),
                origin = location.origin;
              if ((register || recover) && password.length < 14)
                throw Error(
                  "Use at least 14 characters. A unique password from a password manager works best.",
                );
              const result = reset
                ? await auth!.resetPasswordForEmail(email, {
                    redirectTo: origin + "/recover",
                  })
                : recover
                  ? await auth!.updateUser({ password })
                  : register
                    ? await auth!.signUp({
                        email,
                        password,
                        options: { emailRedirectTo: origin + "/account" },
                      })
                    : await auth!.signInWithPassword({ email, password });
              if (result.error)
                throw Error(
                  "Account request failed. Check your details, verification link and connection.",
                );
              if (reset || register)
                say(
                  "Check your email for the next step. Open the link in this browser.",
                );
              else location.replace("/account");
            });
          }}
        >
          {!recover && (
            <label>
              Email
              <input name="email" type="email" autoComplete="email" required />
            </label>
          )}
          {!reset && (
            <label>
              Password
              <input
                type="password"
                name="password"
                autoComplete={
                  register || recover ? "new-password" : "current-password"
                }
                minLength={register || recover ? 14 : 1}
                required
              />
            </label>
          )}
          <button disabled={busy}>
            {reset
              ? "Request reset link"
              : recover
                ? "Set new password"
                : register
                  ? "Register"
                  : "Sign in"}
          </button>
        </form>
        <p>
          <Link href="/sign-in">Sign in</Link> ·{" "}
          <Link href="/register">Register</Link> ·{" "}
          <Link href="/reset">Forgot password?</Link> ·{" "}
          <Link href="/account">Open account</Link>
        </p>
      </>
    );
  }
  if (!user)
    return (
      <>
        {status}
        <Link href="/sign-in">Sign in</Link>
      </>
    );
  const update = (op: Op, b: object = {}) =>
    run(async () => {
      U(account.parse(await call(op, b)));
      say("Account updated.");
    });
  return (
    <>
      {status}
      <fieldset disabled={busy}>
        <legend>Account projects</legend>
        <Link className="btn" href="/new?cloud=1">
          New cloud project
        </Link>
        {token && (
          <button
            onClick={() =>
              run(async () => {
                const d = detail.parse(await call("join", { token }));
                sessionStorage.removeItem("invite");
                location.assign("/workspace?cloud=1&id=" + d.project.id);
              })
            }
          >
            Accept project invitation
          </button>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => load(search));
          }}
        >
          <label>
            Search projects
            <input value={search} onChange={(e) => S(e.target.value)} />
          </label>
          <button>Search</button>
        </form>
        {list?.rows.slice(0, 20).map((x) => (
          <p key={x.id}>
            <a href={"/workspace?cloud=1&id=" + x.id}>{x.name}</a> · {x.role}{" "}
            {x.archived ? "· Archived" : ""}
          </p>
        ))}
        <button
          disabled={!page}
          onClick={() => run(() => load(search, page - 1))}
        >
          Previous
        </button>{" "}
        Page {page + 1}{" "}
        <button
          disabled={(list?.rows.length || 0) <= 20}
          onClick={() => run(() => load(search, page + 1))}
        >
          Next
        </button>
        <h2>Copy from this browser</h2>
        <p>
          Copies include sources, answers and snapshots. Guest approvals are
          cleared. Your original stays here. Copies do not sync.
        </p>
        {local.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              if (
                confirm(
                  "Upload the complete saved copy of “" +
                    p.name +
                    "” to this account?",
                )
              )
                void run(async () => {
                  const project = transfer(p);
                  detail.parse(await call("create", { id: p.id, project }));
                  await load();
                  say("Copy saved. The original remains on this device.");
                });
            }}
          >
            Copy {p.name}
          </button>
        ))}
        <h2>Profile</h2>
        <a
          download="briefready-account.json"
          href={
            "data:application/json;charset=utf-8," +
            encodeURIComponent(JSON.stringify(user, null, 2))
          }
        >
          Download profile and consent history
        </a>
        <form
          onSubmit={(e) => {
            const v = field(e);
            void update("profile", {
              name: v("name"),
              language: v("language"),
            });
          }}
        >
          <label>
            Display name
            <input
              name="name"
              defaultValue={user.display_name}
              maxLength={80}
            />
          </label>
          <label>
            Language preference
            <input
              name="language"
              defaultValue={user.language}
              maxLength={60}
            />
          </label>
          <button>Save profile</button>
        </form>
        <p>
          External AI processing is offline. Preference ·{" "}
          {user.consents[0]?.allowed ? "Allowed" : "Off"}
        </p>
        <button onClick={() => update("consent", { allowed: true })}>
          Allow future external AI processing
        </button>{" "}
        <button onClick={() => update("consent", { allowed: false })}>
          Withdraw consent
        </button>
        <p>
          {user.deletion_requested_at ? (
            "Deletion requested. Manual review is pending. Your account and projects still exist."
          ) : (
            <button
              onClick={() =>
                confirm(
                  "Record a deletion request for manual review? No data will be erased immediately.",
                ) && update("deletion")
              }
            >
              Request account deletion
            </button>
          )}
        </p>
        <button
          onClick={() =>
            run(async () => {
              const { error } = await auth!.signOut({ scope: "local" });
              if (error) throw Error("Sign out failed. Retry.");
              location.replace("/sign-in");
            })
          }
        >
          Sign out
        </button>
      </fieldset>
    </>
  );
}
export function Controls({
  d,
  tab,
  version,
  apply,
}: {
  d: Detail;
  tab: string;
  version: number;
  apply: (op: Op, b: object) => void;
}) {
  const [reviewLink, setReviewLink] = useState(""),
    [role, setRole] = useState("reader"),
    [message, M] = useState("");
  const owner = d.role === "owner",
    p = d.project;
  if (tab === "Participants")
    return (
      <>
        {(owner || d.role === "developer") && (
          <Interviews d={d} apply={apply} />
        )}
        <h3>Project access</h3>
        {owner && (
          <>
            <form
              onSubmit={(e) => {
                const get = field(e);
                void (async () => {
                  try {
                    const session = (await auth?.getSession())?.data.session;
                    if (!session) throw Error();
                    const r = await fetch(
                      process.env.NEXT_PUBLIC_SUPABASE_URL +
                        "/rest/v1/rpc/br_issue_review",
                      {
                        method: "POST",
                        headers: {
                          apikey:
                            process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
                            "",
                          Authorization: "Bearer " + session.access_token,
                          "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                          pid: p.id,
                          recipient: get("recipient"),
                        }),
                        signal: AbortSignal.timeout(12000),
                      },
                    );
                    if (!r.ok) throw Error();
                    const token = z
                      .string()
                      .regex(/^[a-f0-9]{64}$/)
                      .parse((await r.json()).token);
                    setReviewLink(location.origin + "/account#" + token);
                    M(
                      "Review link issued. Refresh Participants to see it in the revocation list.",
                    );
                  } catch {
                    M("Could not issue a verified review link.");
                  }
                })();
              }}
            >
              <label>
                Reviewer’s verified email
                <input name="recipient" type="email" required maxLength={254} />
              </label>
              <button>Create email-bound client review link</button>
            </form>
            {reviewLink && (
              <label>
                Share this review link privately
                <input
                  readOnly
                  value={reviewLink}
                  onFocus={(e) => e.target.select()}
                />
              </label>
            )}
            <p role="status">{message}</p>
            <label>
              Role for invitation or role change
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {["reader", "reviewer", "client", "developer"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <button onClick={() => apply("invite", { role })}>
              Create single-use link
            </button>
            {d.token && (
              <label>
                Share privately within 48 hours
                <input
                  readOnly
                  value={location.origin + "/account#" + d.token}
                  onFocus={(e) => e.target.select()}
                />
              </label>
            )}
            {d.invitations.map((i) => (
              <p key={i.id}>
                {i.role} · expires {i.expires}{" "}
                <button onClick={() => apply("revoke", { target: i.id })}>
                  Revoke
                </button>
              </p>
            ))}
          </>
        )}
        {d.members.map((m) => (
          <article key={m.uid}>
            {m.uid} · {m.role}{" "}
            {owner && m.role !== "owner" && (
              <>
                <button onClick={() => apply("role", { target: m.uid, role })}>
                  Set {role}
                </button>
                <button onClick={() => apply("remove", { target: m.uid })}>
                  Remove
                </button>
              </>
            )}
          </article>
        ))}
      </>
    );
  if (tab === "Project settings" && owner)
    return (
      <button onClick={() => apply("archive", { archived: !d.archived })}>
        {d.archived ? "Unarchive" : "Archive"}
      </button>
    );
  if (tab === "Overview")
    return (
      <article>
        <h3>Add original evidence</h3>
        <form
          onSubmit={(e) => {
            const v = field(e);
            apply("save", {
              project: { ...p, sources: [...p.sources, v("source")] },
            });
          }}
        >
          <label>
            Original message
            <textarea required name="source" />
          </label>
          <button>Save source</button>
        </form>
        <label>
          Attach private UTF-8 text, up to 64 KiB
          <input
            type="file"
            accept=".txt"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                if (file.size > 65536) throw Error();
                const text = documentText(
                  file.name,
                  new Uint8Array(await file.arrayBuffer()),
                );
                if (
                  confirm(
                    "Save this text as permanent project evidence visible to all members?",
                  )
                )
                  apply("save", {
                    project: { ...p, sources: [...p.sources, text] },
                    filename: file.name,
                  });
                M("");
              } catch {
                M("Choose a valid plain text file up to 64 KiB.");
              }
            }}
          />
        </label>
        {message}
        {d.files.map((f) => (
          <p key={f.n}>
            <a
              download={f.filename}
              href={
                "data:text/plain;charset=utf-8," +
                encodeURIComponent(p.sources[f.n])
              }
            >
              {f.filename}
            </a>
          </p>
        ))}
      </article>
    );
  if (tab === "ReadyCheck")
    return (
      <>
        {categories.map((category) => {
          const review = d.reviews.find((x) => x.category === category);
          return (
            <label key={category}>
              {category}{" "}
              {review && "· reviewed against revision " + review.revision}
              <select
                value={review?.decision || "Pending"}
                onChange={(e) =>
                  apply("review", { category, decision: e.target.value })
                }
              >
                {["Pending", "Reviewed", "Blocked", "Not applicable"].map(
                  (x) => (
                    <option key={x}>{x}</option>
                  ),
                )}
              </select>
            </label>
          );
        })}
      </>
    );
  if (tab === "ScopeLock")
    return (
      <article>
        <h3>Version decisions</h3>
        {d.history.map((h) => (
          <p key={h.n}>
            Version {h.n + 1} ·{" "}
            {h.parent === null ? "Original" : "After version " + (h.parent + 1)}{" "}
            · {h.created_at}{" "}
            {h.restored_from !== null &&
              "· Restored from version " + (h.restored_from + 1)}{" "}
            {d.approvals
              .filter((x) => x.n === h.n)
              .map((x) => (
                <span key={x.side}>
                  {" "}
                  · {x.side} approved by {x.actor}
                </span>
              ))}
          </p>
        ))}
        {p.versions[version] && (
          <>
            <p>
              Review the selected snapshot below before approving. Each side
              needs a different account.
            </p>
            {["client", "developer"]
              .filter(
                (side) => (owner && side === "developer") || d.role === side,
              )
              .map((side) => (
                <button
                  key={side}
                  disabled={
                    d.archived ||
                    d.approvals.some((x) => x.n === version && x.side === side)
                  }
                  onClick={() => apply("approve", { n: version, side })}
                >
                  Approve version {version + 1} as {side}
                </button>
              ))}{" "}
            <button
              disabled={d.archived || !(owner || d.role === "developer")}
              onClick={() =>
                confirm(
                  "Replace draft notes and requirements with this snapshot and append a version?",
                ) && apply("restore", { n: version })
              }
            >
              Restore version {version + 1}
            </button>
          </>
        )}
        <form
          onSubmit={(e) => {
            const v = field(e);
            apply("propose", { text: v("text") });
          }}
        >
          <label>
            Propose a scope change
            <textarea name="text" required />
          </label>
          <button>Submit proposal</button>
        </form>
        {d.proposals.map((x) => (
          <p key={x.id}>
            {x.body} · {x.status}{" "}
            {owner &&
              x.status === "Proposed" &&
              ["Accepted", "Rejected"].map((status) => (
                <button
                  key={status}
                  onClick={() => apply("decide", { target: x.id, status })}
                >
                  {status}
                </button>
              ))}
          </p>
        ))}
        <p>
          Proposal decisions leave the draft unchanged until an editor revises
          it.
        </p>
      </article>
    );
  return null;
}

function Interviews({
  d,
  apply,
}: {
  d: Detail;
  apply: (op: Op, b: object) => void;
}) {
  const schema = z.array(
    z.object({
      id: z.uuid(),
      expires: z.string(),
      revoked: z.boolean(),
      prompts: z.array(z.string()),
      answers: z.array(z.string().nullable()).nullable(),
    }),
  );
  const [rows, R] = useState<z.infer<typeof schema>>([]),
    [link, L] = useState(""),
    [msg, M] = useState("");
  async function run(op: string, target?: string) {
    try {
      const id = d.project.id;
      const result = await interviewCall(op, { id, target });
      if (result.token) L(location.origin + "/interview#" + result.token);
      if (op === "revoke") L("");
      R(
        schema.parse(
          (op === "list" ? result : await interviewCall("list", { id })).rows,
        ),
      );
      M("Interviews refreshed.");
    } catch {
      M(
        "Could not complete this action. Check permissions and keep 1–15 open questions.",
      );
    }
  }
  return (
    <article>
      <h3>Client interviews</h3>
      <p>
        Share all currently open questions for one submission within 48 hours.
        Anyone with the link can answer. Identity is unverified. Add follow-up
        questions in Discovery and issue a fresh link.
      </p>
      {d.role === "owner" && (
        <button onClick={() => run("issue")}>Create interview link</button>
      )}{" "}
      <button onClick={() => run("list")}>Review interviews</button>
      {link && (
        <label>
          Share privately
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
        </label>
      )}
      <p role="status">{msg}</p>
      {rows.map((row) => (
        <article key={row.id}>
          Expires {row.expires} ·{" "}
          {row.answers
            ? "Submitted"
            : row.revoked
              ? "Revoked"
              : "Awaiting response"}{" "}
          {!row.answers && !row.revoked && d.role === "owner" && (
            <button onClick={() => run("revoke", row.id)}>
              Revoke interview
            </button>
          )}
          {row.prompts.map((q, i) => {
            const answer = row.answers?.[i],
              p = d.project;
            return (
              <section key={q}>
                <strong>{q}</strong>
                <pre>{answer ?? "To be confirmed"}</pre>
                {answer &&
                  p.questions.some((x) => x.text === q && !x.answer) && (
                    <button
                      onClick={() =>
                        apply("save", {
                          project: {
                            ...p,
                            sources: [...p.sources, answer],
                            questions: p.questions.map((x) =>
                              x.text === q
                                ? { ...x, status: "Answered", answer }
                                : x,
                            ),
                          },
                        })
                      }
                    >
                      Record exact answer as evidence
                    </button>
                  )}
              </section>
            );
          })}
        </article>
      ))}
    </article>
  );
}
