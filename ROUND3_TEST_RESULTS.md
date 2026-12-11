# Round 3 verification · 11 December 2026

This report records the development branch, not a new production release. Tests use synthetic catalogue projects and fixture credentials only. No production database changes, paid services, secret transfers or deployment changes were performed.

## Unit and database integration tests

`pnpm test --reporter=dot`: **88 tests passed in 14 files**. The original clean-clone baseline was 65 passed and 1 failed on Windows SQL line endings. The migration is unchanged; the comparison now normalizes line endings.

The existing PGlite integration suite executes the private platform and subsequent business migrations in a disposable database, checks cross-project isolation and RLS, denies direct writes and revoked sessions, rejects stale revisions and mutated originals, enforces separate approval seats, preserves submitted interview answers and immutable scope/criteria/verification history, and rejects foreign or stale visual references. The pg_jsonschema RPC wrapper is compared against generated Zod schemas; this local emulator does not replace a hosted extension/security-advisor check.

New regression coverage verifies guided memory, explicit versus pending confirmation, latest-answer context priority, exact quote validation on import, duplicate-safe analysis imports, export status/evidence/Unicode, HTML escaping and script-free printable documents, visual input filtering and all six conservative local outline formats. Voice route tests use mocked fetch to check consent/origin/privacy denials, missing configuration, language binding, one-use token expiry, quota/outage errors and simulated timeout recovery. These do not evaluate recognition or translation quality.

## Browser workflow tests

`node scripts/guided-browser.mjs`: **passed**, including guest creation, optional clarification, edited overview, copy/export content parity and reload. Windows clipboard CRLF is normalized only for comparison; downloaded content is not weakened or discarded.

`node scripts/browser.mjs`: **passed**. Covers landing at 390/820/1440px, keyboard skip link, mobile navigation, public/account-unconfigured routes and every advanced workspace view, manual evidence rejection, local feasibility decisions, source answers and persisted scope history. The suite reported no browser errors. Animation frame timing is a diagnostic, not a performance certification.

`pnpm test:round3` (or `node scripts/round3-browser.mjs`): **passed against both the local development server and the final production build served with `pnpm start`**. This suite deliberately intercepts AI/voice endpoints; no external model is invoked. It verifies:

- Guest Describe → Clarify → Review with no automatic external request.
- Prior-answer/rejection memory, follow-up analysis and blocking import of stale suggestions.
- Exact quote rejection, inline wording/category editing, deliverable completion and source retention.
- Full copy/text export parity and escaped printable HTML download.
- Visual input filtering, provider-free outline, editable title and JSON export without invented transitions.
- Workspace layout at 390/820/1440px, with screenshots in ignored `test-results/round3/`.
- Two actual browser tabs, committed changes notification, explicit reload and preserved requirements.
- Invented AI quotation, HTTP 429 cooldown and HTTP 503 recovery, with continued manual review/export.
- Fake microphone plus simulated voice outage, followed by explicitly reviewed Hindi/Telugu/Tamil text source import.

`BR_VISUAL_CASE=Dependencies BR_VISUAL_RECORDED=yes node scripts/visualscope-browser.mjs`: **passed** for the existing recorded-dependency/empty-link path. The script now explicitly retains its requirement before using it in a visual. Live generative visual cases were not run.

## Build, static and dependency checks

- `pnpm lint`: passed.
- `pnpm typecheck`: passed.
- `pnpm build`: passed using the repository's default Turbopack production builder.
- `pnpm build --webpack`: passed on the original audit baseline.
- `pnpm audit --prod`: no known vulnerabilities reported by the package registry at execution time.
- `git diff --check`: passed.

The GitHub workflow now installs bundled Chromium and runs the deterministic Round 3 guest suite against its production build after the existing lint/test/build/type checks. Its remote result is separate from the local checks and must be inspected on the PR.

Windows execution notes: sandboxed browser/server loopback access initially timed out and a rebuild after the unsandboxed server hit an EPERM build-directory cleanup error. Running the local server/browser checks and that rebuild outside the sandbox succeeded. No application data or source directories were deleted to fix those environmental failures. Local browser runs used installed Chrome; bundled Chromium is selected by the CI job.

## Production observation

Read-only GET requests to the existing production homepage and `/api/health` returned 200 with frame denial and no-referrer headers. Health is process liveness only. No authenticated production test or production AI request was made; no new commit was deployed by this task.

## Remaining limitations and release gates

- **Hosted collaboration:** the existing Supabase integration and SQL safeguards are retained and covered locally. This revised UI still needs an authorized two-account hosted run, account-free invitation expiry/revocation/import checks and email recovery/callback testing. No disposable credentials or project environment were present in this clone.
- **Voice:** the existing Gemini Live implementation remains. English/Hindi/Telugu/Tamil metadata and text preservation are tested; human microphone recognition, conversational translation and recovery with real speech remain unverified. Model access/free entitlement must be checked on the owner's configured project. A failed or disconnected voice service never automatically confirms a requirement.
- **AI quality:** prompt changes explicitly preserve negation, conditional wording, exclusions and missing commitments. No new live model classification benchmark was run. Exact quotations prove source membership, not semantic accuracy; human review remains required.
- **Synchronization:** cloud update checks poll while visible (15 seconds and focus). They detect newer revisions and pause writes; they do not merge simultaneous text. The existing database revision check still rejects a race before the next poll. Copy unsaved edits before explicit reload. Offline checks cannot establish current server state.
- **Visuals:** local outlines reuse existing text and links; they are starting layouts, not a verified sitemap/navigation/user journey design. Guest drafts must still be exported before leaving. Shared feedback/version storage is not newly live-tested. Drag-and-drop geometry remains unimplemented.
- **Documents:** plain text and self-contained printable HTML exports are tested. Browser Print → Save as PDF is available from the HTML file; there is no native generated PDF/DOCX download. No claim of a tested PDF pagination engine is made.
- **Public operation:** AI/voice quotas and circuit controls remain process-local. Durable cross-instance abuse controls, hosted security-advisor review, production monitoring, backups/restore and real first-time-user evaluation remain release gates. No infrastructure or subscriptions were changed.

Use `ROUND3_AUDIT.md` for the prioritized continuation roadmap and preserved unpublished-work findings.
