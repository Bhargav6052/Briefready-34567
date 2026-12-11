# Round 3 repository audit · 11 December 2026

## Baseline and unpublished work

The audited remote is `Bhargav6052/Briefready-34567`. The clean clone started at `eec5927` on `main`. Its 22 commits include the merged Round 2 PR #1, `fix/round2-flash-lite` (`3554136`). Remote refs at audit time were `main` and that fix branch; no Round 3 development branch existed. Development continues on `feat/round3-development`. Main is not modified or force-pushed.

The neighboring `../briefready` directory is an existing Express/Vite application with a `studio` copy of this Next.js application. Neither directory has Git metadata. It was preserved, not used as the new deployment target. Comparison with the cloned tracked files, ignoring CRLF/LF, found content differences in 17 files: `DESIGN_SYSTEM.md`, `next-env.d.ts`, `next.config.ts`, `src/app/{brain,cloud,communication,guided-workspace,layout,live-voice,ui,verification,visualscope,voice,workspace}.tsx`, `src/app/globals.css`, `src/lib/ai/registry.ts` and `src/lib/project.ts`. Additional files include integration scripts and speech input work. Those differences have no local commit history with which to establish authorship or sequence. They have not been silently imported or overwritten. Unpublished changes on other machines cannot be discovered from this workspace.

## Architecture and retained functionality

The actual GitHub application is a Next.js 16.5 / React / TypeScript modular monolith, installed using its frozen pnpm lockfile. Guest drafts use IndexedDB with optimistic revisions. Authenticated projects use Supabase Auth and user-scoped RPCs. The SQL core serializes mutations using project row locks and checks membership, active sessions, email confirmation, role boundaries, append-only evidence and immutable versions. Nine existing migrations define the platform, RPC schema, interviews, alignment, review links, version verification, approval seats, alignment resolution and visual versions.

The primary interface is Describe → Clarify → Review. Separate advanced views expose requirements, discovery, BriefBrain, BriefVoice, deliverables, ScopeLock, ReadyCheck, participants and project settings. Analysis, communication, voice and visual generation have same-origin Next.js endpoints. Google Gemini is server configured; optional APInex remains disabled. Model output is a proposal, not an approval. Exact quote membership is enforced, but does not prove that the model interpreted a sentence correctly.

The audit covered the source tree, tests, migrations, package/configuration files, engineering instructions, architecture/security/data/API documentation, roadmap and delivery history. Several older milestone statements in the docs are stale: for example, the original architecture says AI/audio are disconnected while later commits implement both. Historical verification is evidence for its recorded revision only.

## Baseline checks

- Locked dependency installation succeeded using Node 24.22.1 and pnpm 11.25.0.
- `pnpm lint` and `pnpm typecheck` passed.
- `pnpm build --webpack` passed.
- `pnpm test`: 65 passed, 1 failed. The generated SQL contract comparison differed only in Windows line endings; normalize the test comparison, preserving the migration itself.
- Read-only production GET `/` and `/api/health` both returned 200. Frame denial and no-referrer headers were present. Health reports process liveness (`foundation`), not database/provider readiness. No production content was created, migrations applied, settings changed or deployment initiated.

## Feature assessment and priority

### P0 · Core workflow integrity

Existing: guest project creation, guided stages, source validation, human retention/rejection, independent cloud approvals, plain-text export and manual editing. Defects found: guided analysis omits prior-answer/rejection memory; follow-up analysis is hard to discover; saved draft requirements disappear from exported scope until client approval; delayed suggestions can be imported after context changes; checklist/manual requirement entry require advanced navigation. Stabilize these before expanding the product. Keep pending and confirmed scope distinct in every output.

### P0 · Concurrent work and authorization

Existing: database row locks and stale-write rejection, independent approval seats, revoked-session checks, RLS, one-use expiring interview capabilities, explicit developer import of submitted answers. Missing: an obvious way for an open workspace to learn about another editor's update. Add read-only change detection and an explicit reload, keeping unsaved input in place until the user chooses to reload. Do not guess how to merge conflicting requirement wording. Verify cloud changes with disposable identities on the configured environment before claiming a new hosted handoff.

### P1 · BriefVoice reliability

Existing: ephemeral Gemini Live sessions, English/Hindi/Telugu/Tamil language selection, transcription and reviewed source import, automatic/manual turns, optional interview audio. Gaps: setup may stay connecting for the full session window, unsupported audio initialization can throw, transcript and output audio lack suitable local bounds, human multilingual recognition/translation quality is unverified. Harden recovery and verify an explicit text fallback. Do not replace the working provider or activate paid services. A successful mocked fallback is not successful speech recognition.

### P1 · VisualScope grounding and resilience

Existing: six structured visual formats, requirement references, editable nodes/edges, JSON export, immutable shared versions, client feedback and stale-version decisions. Defect: proposed/unclear/excluded requirements can be selected for generation. Restrict generation to clear retained requirements (cloud requires client intent confirmation). Add a provider-free outline using only existing requirement wording and recorded dependencies. Navigation or journey ordering remains an explicit human decision. Guest visual persistence, drag-and-drop geometry and semantic evaluation remain separate work; do not present a requirement outline as a finished design.

### P1 · Usability and documents

Retain the visual identity and three-stage workflow. Improve responsive cards, hierarchy, focus visibility, compact role guidance, inline wording/category editing, deliverable checks and escaped printable document export. A printable HTML document can be saved to PDF by the browser; native PDF/DOCX generation remains distinct and must not be advertised as delivered.

### P2 · Release gates

Run unit/database integration tests, the existing browser suites and new guest regressions. Cover provider quota, malformed evidence, unavailable services, two local tabs and 390/820/1440px layouts. Keep test doubles explicit. Rerun hosted collaboration, invitation revocation, email callbacks/recovery and human microphone sessions with authorized test identities and configured secrets. Durable provider quotas across Vercel instances, global abuse protection, production recovery/backup verification and full language evaluation remain launch requirements. Production changes require owner approval.

## Implementation order

1. Preserve local work; branch from the remote baseline; establish genuine test/build results.
2. Stabilize evidence, adaptive context, manual editing, export semantics and deliverables without schema changes.
3. Add conflict-safe update notifications, retaining existing database concurrency controls.
4. Harden voice recovery and provide a reviewed multilingual text alternative.
5. Ground visual generation and offer conservative local outlines.
6. Run and document regression checks; commit logically, push the development branch and open a reviewable PR. No merge or deployment.

Current execution results and remaining gates belong in `ROUND3_TEST_RESULTS.md`; this audit preserves the baseline findings.
