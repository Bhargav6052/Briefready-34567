"use client";
import { useState } from "react";
import { Logo, Art } from "./art";
import { engines } from "../lib/engines";
export function Brand() {
  return (
    <Link className="brand" href="/">
      <Logo />
      BriefReady
    </Link>
  );
}
export function Header() {
  const [open, set] = useState(false);
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          set(false);
          document.getElementById("menu")?.focus();
        }
      }}
    >
      <Brand />
      <button id="menu" aria-expanded={open} onClick={() => set(!open)}>
        Menu
      </button>
      <nav className={open ? "open" : ""}>
        {[
          ["Product", "/features"],
          ["How it works", "/how-it-works"],
          ["Product tour", "/tour"],
          ["About", "/about"],
        ].map(([n, h]) => (
          <a key={h} href={h}>
            {n}
          </a>
        ))}
      </nav>
      <div className="row">
        <Link href="/sign-in">Sign in</Link>
        <Link className="btn" href="/new">
          Start a project <span>↗</span>
        </Link>
      </div>
    </header>
  );
}
export function Icon({ i }: { i: number }) {
  return (
    <svg
      aria-hidden
      width="39"
      height="39"
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      {i === 0 ? (
        Array.from({ length: 7 }, (_, k) => (
          <ellipse
            key={k}
            cx="20"
            cy="20"
            rx="9"
            ry="18"
            transform={"rotate(" + k * 26 + " 20 20)"}
          />
        ))
      ) : i === 1 ? (
        [7, 16, 27, 19, 35, 24, 13, 6].map((h, k) => (
          <path
            key={k}
            strokeWidth="2.6"
            strokeLinecap="round"
            d={`M${4 + k * 4.5} ${20 - h / 2}v${h}`}
          />
        ))
      ) : (
        <path
          d={
            i === 2
              ? "M20 3 38 13 20 23 2 13Z M2 20l18 10 18-10M2 27l18 10 18-10"
              : "M35 16a16 16 0 1 1-8-10M12 19l7 7L36 7"
          }
        />
      )}
    </svg>
  );
}
export function Hero() {
  const [s, set] = useState(1);
  return (
    <>
      <section className="hero">
        <div>
          <small>Project discovery & scope</small>
          <h1>
            Clear before
            <br />
            <em>you build.</em>
          </h1>
          <p>
            Start with the client’s own words. Resolve open questions, agree on
            scope, and verify the handoff in one workspace.
          </p>
          <div className="row">
            <Link className="btn large" href="/new">
              Start a project <span>→</span>
            </Link>
            <Link className="btn outline large" href="/tour">
              ▷ &nbsp; Product tour
            </Link>
          </div>
          <p className="hero-note">
            Start with a pasted request. Guest editing and export are available
            without an account.
          </p>
          <div className="roles">
            <Link href="/new?mode=Client">I’m a client ↗</Link>{" "}
            <Link href="/new?mode=Developer">I’m a developer ↗</Link>
          </div>
        </div>
        <figure>
          <Art stage={s} />
          <figcaption>
            <button
              aria-label="Previous stage"
              onClick={() => set((s + 2) % 3)}
            >
              ←
            </button>
            <b aria-live="polite">
              0{s + 1} &nbsp; / &nbsp;{" "}
              {["Capture ideas", "Structure the brief", "Agree on scope"][s]}
            </b>
            <button aria-label="Next stage" onClick={() => set((s + 1) % 3)}>
              →
            </button>
          </figcaption>
        </figure>
      </section>
      <section className="strip">
        {engines.map((n, i) => (
          <a key={n} className={"tone t" + i} href={"/features#engine" + i}>
            <Icon i={i} />
            <div>
              <strong>{n}</strong>
              <br />
              {
                [
                  "Clarify requirements",
                  "Talk through ideas",
                  "Track scope changes",
                  "Identify blockers",
                ][i]
              }
            </div>
          </a>
        ))}
      </section>
      <section className="dark">
        <small>From ambiguity to clarity</small>
        <h2>“Can you build a simple website?”</h2>
        <p>
          Simple might mean a catalogue to one person and a checkout to another.
          Capture the original request, write down what needs a decision, and
          review the brief from both sides.
        </p>
        <Link className="btn outline" href="/projects">
          Try BriefReady as a guest →
        </Link>
      </section>
    </>
  );
}
export function Tour() {
  const [i, set] = useState(0);
  return (
    <>
      <div className="row">
        {["Capture", "Clarify", "Review", "Handoff"].map((v, k) => (
          <button aria-pressed={i === k} key={v} onClick={() => set(k)}>
            {k + 1}. {v}
          </button>
        ))}
      </div>
      <article aria-live="polite">
        <h2>
          {
            [
              "Keep the original words",
              "Ask one question",
              "Check the evidence",
              "Save a shared understanding",
            ][i]
          }
        </h2>
        <p>
          {
            [
              "Paste the request into a local project. The original stays available as you edit.",
              "Record the biggest missing decision first. Answer, defer or skip it in Discovery.",
              "Select a source and quote it exactly. Review the interpretation from each perspective.",
              "Save a local snapshot, compare revisions and download the brief. Online sharing is pending.",
            ][i]
          }
        </p>
        {i < 3 ? (
          <button onClick={() => set(i + 1)}>Next →</button>
        ) : (
          <Link href="/new">Start a project →</Link>
        )}
      </article>
    </>
  );
}

import Link from "next/link";
