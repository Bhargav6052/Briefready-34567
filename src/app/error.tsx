"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="page">
      <h1>This page couldn’t load.</h1>
      <button onClick={reset}>Try again</button>{" "}
      <Link href="/projects">My projects</Link>
    </section>
  );
}

import Link from "next/link";
