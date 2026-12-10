# Round 3 implementation notes

The existing Next.js/Supabase architecture is retained. Guest transactions still reject stale revisions; a BroadcastChannel, focus checks and 15-second visible-page polling now notify an open workspace of newer revisions. Cloud projects use read-only revision polling on the same schedule. Notifications pause writes and offer an explicit reload, so unsaved form input is not automatically replaced. Database row locks and authorization remain the authority; no migration is needed. Offline polling failures do not claim successful synchronization. Concurrent text is not automatically merged.

Guided and advanced discovery share bounded prior-answer/rejection memory. Saved snapshots are not counted as approvals. New answers receive context priority while retaining their source indexes. Analysis imports revalidate exact quotations; both analysis surfaces bind suggestions to their source/question/requirement state. Draft exports separate retained, proposed, blocked, excluded and rejected work from confirmed intent and feasibility. The escaped printable HTML document contains no external resource or executable script.

Visual generation selects clear retained requirements; cloud inputs also require client intent confirmation. Provider-free outlines reuse recorded wording and dependencies and infer no navigation. Voice connection setup is bounded to 20 seconds, transcripts are capped at 15,000 characters, and failures preserve the text alternative. These changes do not establish live provider language quality or new hosted collaboration verification. See ROUND3_AUDIT.md and ROUND3_TEST_RESULTS.md.

# Earlier Milestone 3 implementation

The Next.js editor chooses IndexedDB for guests and explicitly selected account routes for cloud work. Guest writes use a local revision. Cloud writes carry a per-project revision and commit under a PostgreSQL row lock. The UI waits for the returned state. A lost response requires reopening the project to check the commit.

Browser Supabase Auth uses PKCE, session restoration and refreshed bearer tokens. The Next POST handler bounds the incoming stream, checks origin and validates Zod commands. The service verifies identity and maps errors. The repository forwards the user's JWT to one validated RPC. SQL rechecks the active session, confirmed email and membership even when called directly. The schema contract test checks the generated JSON schemas against TypeScript. Future changes need forward migrations.

The editor sends a bounded aggregate to preserve its existing interactions. Normalized evidence, answers, decisions and versions are reconciled in one transaction. The aggregate duplicates some relational state. Large projects will need incremental writes. AI and live audio remain disconnected.

---

## Earlier milestones and design notes

The current implementation above supersedes earlier status statements and proposed designs below.

# BriefReady architecture

## Status and decisions

This is the Milestone 1 architecture baseline. It is a modular monolith in one Next.js App Router application, with explicit domain boundaries and server-only provider access. Begin with the preferred stack from the brief: Next.js, React, TypeScript, Tailwind-compatible CSS tokens, Zod, Supabase PostgreSQL/Auth/private Storage, Gemini behind a provider interface, Vitest and Playwright. Avoid a separate backend until an actual runtime constraint requires it.

The owner-designated BriefReady GitHub repository was inspected read-only and contains no application files. This local repository began empty. Markloom was cloned to a temporary directory for read-only review; its repository, credentials, and infrastructure were not changed or reused.

## System boundaries

```text
Browser
  ├─ Next.js pages (server components by default; focused client components)
  ├─ Guest drafts in IndexedDB (planned; no guest persistence code yet)
  └─ same-origin /api/v1 requests
       └─ Next.js route handlers
            ├─ domain services: discovery, evidence, scope, readiness
            ├─ Supabase user-scoped client → Auth, PostgreSQL RLS, private Storage
            └─ AI provider interface → Gemini server-side, only after consent
```

ScopeLock, ReadyCheck, BriefBrain and BriefVoice share project and requirement records. They are domain modules, not separate applications or independent sources of truth. Approved changes are committed transactionally; voice and AI output can only create proposals.

## Runtime decisions

- Next.js App Router Route Handlers provide ordinary versioned APIs. Keep sensitive calls on the Node.js runtime unless a route is proven edge-safe.
- Guest projects remain in IndexedDB. Any request sending guest content to Gemini requires a clear user action and consent; server-side guest content is transient unless the user opts into account transfer.
- Registered project data lives in an owner-dedicated Supabase project, isolated from Markloom. Enable RLS on every exposed table and private object bucket. Use user-scoped credentials for normal access; any privileged server operation must be narrowly scoped and reviewed.
- Gemini integration uses a provider adapter with structured output and Zod validation. Model identifiers are configuration, not assumptions in browser code. The model cannot write approved scope.
- The official [Gemini Live API overview](https://ai.google.dev/gemini-api/docs/live) documents browser-to-provider WebSocket connections and recommends ephemeral tokens for production client-to-server sessions. Preferred evaluation path: a server route mints narrowly constrained, short-lived tokens; the browser connects directly. This remains a proposed integration until owner credentials, model availability, cost, terms, and real Indian-language evaluation are checked. If requirements force a relay, that is a separate deployment decision.
- Hosting constraints still need to match the actual session design. [Vercel function durations are bounded](https://vercel.com/docs/functions/limitations), so do not promise indefinite connections or put permanent provider secrets in the browser.
- No email delivery, billing, paid infrastructure, domain, or public deployment is selected or configured in Milestone 1.

## Trust boundaries

1. Browser input and uploaded documents are untrusted.
2. API routes authenticate and authorize every registered-project operation; IDs are not authorization.
3. Database RLS independently enforces project membership and role limits.
4. External model responses are untrusted structured suggestions. Validate schema, source IDs, exact quote membership, enums and state transitions deterministically.
5. Approved requirement/version rows are append-only by policy; corrections create a proposal or new version with actor, reason and approval binding.

## Markloom quality review

Read-only review of Markloom README, architecture, API contract, CI, security, privacy, deployment and limitations documents found useful practices: distinguish health from readiness, keep provider secrets server-side, preserve RLS as a second authorization layer, explicitly gate external AI processing, use bounded workers/retries, test a real failure path, and record unverified production claims. BriefReady uses these as engineering principles while selecting a new product identity, data model and codebase.

## Compatibility sources reviewed

- [Next.js App Router](https://nextjs.org/docs/app) and [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers): file-based server routes using Web Request/Response APIs.
- [Next.js installation](https://nextjs.org/docs/app/getting-started/installation): Node.js 20.9 minimum; this workspace has Node 24.22.3.
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security): enable RLS on exposed tables and test policies; grants and policies both matter.
- [Gemini structured outputs](https://ai.google.dev/gemini-api/docs/structured-output): the official API supports schema-constrained output and JavaScript Zod schemas; BriefReady still must validate output and evidence locally.
- [Vercel function limits](https://vercel.com/docs/functions/limitations): request bodies and function duration are bounded; keep document upload direct-to-private-storage or otherwise bounded.

Provider model access, ephemeral-token limits, current SDK behavior, regional availability, pricing, privacy terms, and actual target-language quality remain to be verified before implementing or advertising those integrations.

## Implemented in Milestone 2

The earlier service diagram remains a target. App Router serves public sections and a client workspace. src/lib/project.ts defines local snapshots, comparison, export and IndexedDB transactions. Each write checks the stored revision inside the transaction. A stale tab must reload. No background sync or transfer occurs. Both perspectives use one project. Original text and answers are append-only in the UI. Local proposals can be revised, resetting decisions. Voice loads on demand. Only /api/health is a server API.
