import { Account } from "../cloud";
import { notFound } from "next/navigation";
import { Tour, Icon } from "../ui";
import { engines, details } from "../../lib/engines";
import Workspace from "../workspace";
const pages: Record<string, string[]> = {
  features: [
    "One brief, four perspectives",
    "Capture the original request, clarify expectations and review the evidence together. Guest projects support editing and export. Cloud collaboration uses verified accounts.",
  ],
  "how-it-works": [
    "How it works",
    "1. Choose a client or developer view and paste the request. Both views use the same local project.",
    "2. Add open questions in Discovery, record answers and link exact quotations to proposed requirements.",
    "3. Review intent and feasibility separately. Compare snapshots in ScopeLock and inspect gaps in ReadyCheck.",
    "4. Edit and export the brief. Share the downloaded file yourself.",
  ],
  tour: [
    "Product tour",
    "Follow a request from the first conversation to handoff.",
  ],
  about: [
    "A clearer starting point",
    "BriefReady helps clients and developers agree on what to build. Keep the original words nearby, make uncertainty visible and let people decide what belongs in scope.",
  ],
  help: [
    "Help",
    "Where are my projects? Open My Projects in the same browser and on the same address. Private browsing or clearing site data can erase drafts. Export important work first.",
    "How do I verify a requirement? In Requirements, choose the original request or an answer. Copy the exact words, including punctuation. A match establishes wording only.",
    "Can I invite someone? In a connected account project, owners can share a private invitation from Participants.",
  ],
  contact: [
    "Contact",
    "A public support address has not been published. If you received this preview directly, reply to the person who shared it. Include the page and steps to reproduce the issue. Leave out private requests and credentials.",
  ],
  privacy: [
    "Privacy in this preview",
    "Guest projects, answers, preferences and snapshots use IndexedDB in this browser. Anyone using this browser profile can access them. Account projects and explicitly copied drafts are stored in Supabase and shared with invited members. Optional AI features send the displayed context to Google Gemini after consent. Voice sends microphone audio during an active session. BriefReady only saves a transcript when you choose to save it as evidence.",
    "The local server receives page requests and may log paths and technical errors. Project links contain random identifiers. No analytics SDK is installed.",
    "Use Settings to export or remove local data. Downloads and clipboard copies remain under your control. Clearing site storage can also erase projects.",
  ],
  terms: [
    "Preview terms",
    "This development preview is for evaluating project discovery. Only enter material you have permission to use. Keep independent copies of your work.",
    "Local decisions are editable personal records. Verify requirements, estimates and agreements with participants directly. Formal service terms remain under review.",
  ],
  account: ["Your account"],
  reset: ["Reset password"],
  recover: ["Choose a password"],
  "sign-in": ["Sign in", "Open your account projects or continue as a guest."],
  register: [
    "Create account",
    "Guest drafts stay on this device until you choose to copy them.",
  ],
};
export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section: s } = await params;
  if (["projects", "new", "workspace", "settings"].includes(s))
    return <Workspace section={s} />;
  if (!Object.hasOwn(pages, s)) notFound();
  const [title, ...copy] = pages[s];
  return (
    <section className="page prose">
      <small>BriefReady</small>
      <h1>{title}</h1>
      {copy.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {s === "tour" && <Tour />}
      {s === "features" &&
        engines.map((n, i) => (
          <article id={"engine" + i} className={"tone t" + i} key={n}>
            <Icon i={i} />
            <h2>{n}</h2>
            <p>{details[i]}</p>
          </article>
        ))}
      {["account", "reset", "recover", "sign-in", "register"].includes(s) && (
        <Account section={s} />
      )}
      <div className="row">
        <Link className="btn" href="/new">
          Start a project →
        </Link>
        <Link href="/projects">My projects</Link>
        {s === "contact" && <Link href="/help">Read help</Link>}
      </div>
    </section>
  );
}

import Link from "next/link";
