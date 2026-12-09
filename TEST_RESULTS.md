# Live verification · 9 December 2026

- Direct Google Gemini **gemini-3.5-flash** returned HTTP 200 with structured requirements and ranked questions. The synthetic Chrome run verified exact source quotations, explicit import and IndexedDB reload. Screenshot in docs/analysis.png.
- Supabase signup email was delivered and its PKCE confirmation opened the authenticated account. A synthetic guest project was copied and reopened after refresh.
- Hosted browser test issued an interview link, submitted one answer, found it in the developer review queue, explicitly recorded the exact text as evidence, and found the answer after refresh. Submission created no confirmed requirement. Replay and revoked links were rejected.
- Hosted PostgreSQL rollback test rejected an expired link under the anonymous role and verified the role cannot select project rows or execute br_command. This checks hosted database authorization independently of the UI.
- 45 tests, TypeScript, ESLint, production build, guest Chrome regression and dependency audit passed. Audit reported zero known vulnerabilities.
- Hosted advisors reported nine RLS tables with intentional deny-by-default access, seven unused indexes and a leaked-password protection warning. Full independent account approvals and password reset completion remain unverified.

## Alignment and provider integration

- 47 automated tests passed, including independent client and developer roles, denial of client cost estimates, cross-project requirement references and verified-email invitation binding. The hosted owner interpretation persisted after a browser reload.
- Direct Gemini 3.5 Flash passed the guest Chrome import and reload test after the provider orchestration change. Communication Bridge returned valid structured output with a synthetic bookstore explanation.
- Gemini 4 Live accepted a single-use token and returned PCM for a synthetic Telugu-language request. Chrome also streamed a non-silent synthetic English speech fixture through the microphone path, received provider transcription and PCM audio, and saved an explicitly reviewed transcript. The initial OS speech fixture was silent and was replaced. Native microphone and multilingual quality remain unverified. Screenshot in docs/voice-live.png.
- APInex returned HTTP 403 on the synthetic completion request without an API key. No client data was sent.
- Latest hosted advisors showed one leaked-password protection warning, ten informational deny-by-default policy notices and seven unused-index notices.

---

## Earlier baseline

# Milestone 3 verification · 2026-12-08

Before changes, four tests, lint, type checking and the existing Chrome workflow passed. After changes, the frozen installation, TypeScript, ESLint and all 40 Vitest tests passed. A clean independent installation built successfully with Next webpack. The first temporary build omitted workspace install settings. Including them fixed that setup failure. The dependency audit went from seven findings to zero after updating Zod, Vitest and the ESLint minimatch dependency.

PGlite ran the core migration against disposable PostgreSQL with three synthetic Auth identities, test session claims and a test-only core execution grant. Tests cover RLS under extra read grants, role denial, cross-project references, rollback, immutable evidence and versions, restoration, independent approvals, invitation expiry and revocation, consent, deletion and invalid requests. The HTTP suite includes an unreachable identity endpoint. The second migration was compared with generated Zod schemas. Its pg_jsonschema execution requires Supabase and was not tested here.

Local Chrome passed guest creation, clarification, exact evidence rejection, requirement review, persistence after refresh and history comparison. Checked page errors, console errors and HTTP failures. Screenshots include [desktop history](docs/history-desktop.png), [mobile history](docs/history-mobile.png) and [requirement review](docs/review.png). Loopback curl returned 200 for the homepage, projects, workspace, new, account, sign-in, register, reset, recover and health. An unauthenticated list request returned 401.

No live cloud tests passed or ran. After provisioning, verify registration, confirmation and recovery with test mailboxes. Supply BR_TEST_ONLY=yes and BR_TEST_EMAIL_A, BR_TEST_PASSWORD_A, BR_TEST_EMAIL_B and BR_TEST_PASSWORD_B privately to pnpm test:cloud for two distinct verified test accounts. Use only a dedicated test environment. The script creates a QA project and leaves it for inspection. Verify upload, transfer conflicts, deletion and callback settings separately.

---

## Earlier milestones and design notes

The current implementation above supersedes earlier status statements and proposed designs below.

# Test and verification record

## Milestone 1

**State:** All Milestone 1 local checks passed.

| Check | Result |
| --- | --- |
| `pnpm typecheck` | Passed with Node.js 24.22.3. |
| `pnpm lint` | Passed with ESLint 10.14.0 flat config. |
| `pnpm test` | Passed: 1 Vitest file, 1 test. Use the bundled managed Node runtime in PATH; ChatGPT's default Node executable could not load the macOS Rollup native module. |
| `pnpm build` | Passed: Next.js 16.5.0, static `/` and dynamic `/api/health`. Used the managed Node runtime and `NEXT_SWC_PATH=/private/tmp/briefready-swc`. |
| Local HTTP smoke | Passed: `GET /api/health` returned HTTP 200 with `{"status":"ok","stage":"foundation"}`; `GET /` returned HTTP 200 and rendered the foundation status. Server ran on 127.0.0.1:3001 because port 3000 was already occupied. |
| `pnpm install --frozen-lockfile` | Passed: lockfile verified; already up to date with pnpm 11.25.0. |

No live Supabase, Gemini, voice, authentication, file-upload, production or cross-tenant checks have been performed. Do not infer those results from a local build.

The first sandbox test/build attempt failed because the default Node binary could not load native macOS modules and Next could not write its cache under the home directory. Using the provided managed Node runtime and a cache in `/private/tmp` resolved the environment issue; no product-code workaround was added.

## Milestone 2 · 7 December 2026

Node 24.22.3. pnpm typecheck and pnpm lint passed. pnpm test passed four tests including server-rendered components, changes and health. next build --webpack passed in a temporary source copy to preserve the running dev server. Hosted CI and the default production Turbopack path were not run for this milestone.

pnpm test:browser passed in isolated local Chrome. Public routes, health, mobile menu, all workspace views, invalid quote rejection, matched evidence, developer decision persistence and snapshot comparison were exercised. No captured console or page errors on the final run. Initial checks found a client module array incorrectly accessed by the server and a skip link shifting mobile click targets. Shared constants and positioned focus styling fixed these. Keyboard sampling covered Tab to skip and Enter on Menu. Screenshots in docs include a disposable QA project. Homepage widths matched 1440, 820 and 390. A desktop animation sample recorded 56 frame callbacks over about 900 ms with a maximum interval of 16.8 ms. This measures callback timing only. Six foreground tokens against ivory measured 5.34–14.48 to one. No full accessibility audit, physical device, cross-browser, live integration or production journey tests.

## ReadyCheck version verification · 9 December 2026

- 48 automated tests passed. The PostgreSQL suite checks frozen criteria, pending criteria added after a snapshot, denied writes by a nonmember, rejected cross-version writes, and append-only failed and passed observations.
- Hosted Chrome verified a synthetic requirement, linked criterion, saved snapshot, failure after refresh, and both attempts in retest history. The UI withheld readiness without independent approvals. Screenshot captured in the browser test output.
- The migration was applied to the designated BriefReady project as version 20261208205647. Both new tables enforce RLS and have no direct application grants. The security advisor reports the existing leaked-password protection warning and 12 informational deny-by-default notices.

## Approval seats and alignment confirmation · 9 December 2026

- Direct Gemini 3.5 Flash returned genuine structured analysis in Chrome after the contextual BriefBrain updates. Exact source evidence, reviewed import and reload passed. The synthetic result is captured in docs/analysis.png.
- The test suite now has 53 tests. It verifies strict client and developer approval roles, isolated project access, evidence-backed classification, two confirmations of the same wording, stale proposal rejection, bounded body sizes and credential rejection before external AI calls.
- Hosted migrations approval_seats and alignment_resolution were applied. The Supabase advisor reports one existing leaked-password warning and 14 informational private RLS notices.
- scripts/handoff-browser.mjs exercises the full hosted positive and negative flow with separately authenticated QA identities. The dashboard session expired before the two fixtures could be provisioned. This script has not completed a live run. The earlier hosted guest analysis, link, version, verification and reload results remain separately verified.

- TypeScript, ESLint, the isolated webpack production build and the local Chrome regression passed. Chrome initially found two visible “Offline” labels in the current voice worktree. The regression now selects the live voice status element. The dependency audit reported zero known vulnerabilities.

## Two-account hosted handoff · 9 December 2026

The dedicated Supabase project retained its two original accounts and received two disposable verified QA identities. Separate Chrome contexts created and opened a cloud project, ran real Gemini with exact evidence, submitted a scoped interview, imported answer evidence, redeemed an email-bound invitation and confirmed the same mismatch resolution from both sides.

The owner and client were denied when attempting each other's approval seat. Both independently approved version 1. ReadyCheck withheld readiness after a failed observation, reached the ready verdict after a passing retest, and retained both attempts after refresh. Markdown export contained the approved requirement and original source. Changing the draft preserved the frozen version and approvals and withdrew the current ready verdict.

An initial browser test filled the previous route's profile field because the new form was still loading. Waiting for the Start a project heading and the cloud submit control fixed the test. See docs/qa-handoff-ready.png for the passing state.

## ImpactLens · 9 December 2026

- 55 automated tests, TypeScript, ESLint, the clean production build, guest Chrome regression and dependency audit passed. The audit reported zero known vulnerabilities. Supabase still flags the existing leaked-password warning and private RLS notices.
- Hosted Chrome used the same disposable developer account to record a dependency, save the baseline, edit the upstream requirement, and verify both direct change and downstream review in ScopeLock. A locator for the multiple select initially timed out. Scoping to the actual select inside its requirement card fixed the browser check. The focused run resumed the existing QA project. See docs/qa-impactlens.png.

## Advanced product work · 9 December 2026

- VisualScope hosted Chrome saved a linked wireframe, recorded approval, saved a child revision and found both after refresh. Changing a linked requirement flagged the original proposal while preserving its earlier review. Migration 20261208212854 is live in the dedicated project.
- Real Gemini generation passed the website sitemap, e-commerce wireframe, mobile user journey and SaaS client/developer flow cases. Initial provider requests timed out on the larger graph schema. A compact indexed provider schema plus strict project ID and edge checks in the app passed. The mobile fixture checked viewport overflow. Screenshot in docs/qa-visualscope.png.
- Communication Bridge passed both client-friendly explanations and developer clarification questions in Chrome. The browser edited the resulting drafts.
- BriefVoice manual and automatic speech turns passed with the synthetic English audio fixture, genuine PCM output and transcription, and explicit reviewed-source storage. Screenshot in docs/voice-auto.png. This does not verify human languages or the complete voice-in-interview flow.
- Latest package audit found zero known vulnerabilities. The hosted security advisor reports one existing leaked-password warning and 17 informational deny-by-default RLS notices. The full hosted two-account rerun for the current build awaits disposable sign-in.

- The screen-hierarchy example also passed with genuine Gemini in Chrome. The provider returned HTTP 429 twice for the remaining dependency example. The separate recorded-link dependency diagram passed in Chrome, including the empty-link state, and automated tests verify real links and omitted out-of-selection links. The suite now has 58 tests.
- A clean Git archive build passed without the parallel voice files or local credentials. The tracked credential pattern scan found zero matches. The Supabase performance advisor returned eight informational unused-index findings and every private application table had RLS enabled.

## Three-stage workspace · 9 December 2026

- 61 automated tests passed. New tests cover optional skips, critical questions, unchanged approval scope after a display rename, and suggested requirements without implied sign-off. TypeScript and ESLint passed.
- Chrome verified the mobile guest path from creation to clarification, optional skip, brief export, and reload. The manual fixture completed in about 1.4 seconds in a local automated run. This is a smoke test, not a human usability measurement.
- With the explicit Gemini checkbox selected, the browser automatically requested analysis after the create action. The real provider returned HTTP 429. The UI displayed the provider limit and the same project remained editable and exportable. The fallback run took about 1.9 seconds. This run does not establish time to useful AI output.
- The desktop and mobile browser regression and production build passed. The dependency audit reported zero known vulnerabilities.
- The hosted harness now checks the consolidated client and developer approval controls. Running it again requires two usable disposable accounts. Earlier hosted evidence remains valid for the previously tested version. No fresh-customer usability results are claimed.

## Core release candidate · 9 December 2026

- A synthetic Gemini 3.5 Flash probe returned HTTP 429 `RESOURCE_EXHAUSTED`. Google reported `GenerateRequestsPerDayPerProjectPerModel-FreeTier`, a limit of 20, and `RetryInfo` of 547 seconds at the time of the probe. This identified the daily request cap. [Google rate limits](https://ai.google.dev/gemini-api/docs/rate-limits)
- On the production-mode local server, Chrome displayed the real quota denial, honored `Retry-After`, and finished the manual workflow in 1,562 ms. It saved a clarification decision and edited wording, matched the clipboard and Markdown file, and reopened the same draft after refresh. The full guest Chrome regression passed. This is synthetic automation timing.
- After the reset, genuine Gemini through the configured `gemini-3.5-flash` endpoint returned HTTP 200 for a searchable book catalogue and a ceramics workshop booking site. The first useful draft appeared 13,401 ms after Create on the local production build for the catalogue, and 17,368 ms after Create on the local candidate for ceramics. Both validated verbatim evidence and prioritized questions, imported suggestions, edited the brief, matched the clipboard to the export and refreshed successfully. The first ceramics attempt exceeded the 50-second deadline and returned HTTP 504. The recorded success came from one deliberate rerun.
- 66 automated tests passed across 12 files, including quota classification, one in-flight request ID per process, no upstream call during the daily cooldown, isolated approvals and immutable evidence. Isolated PostgreSQL rejected expired, revoked and replayed interview links. Chrome against the dedicated hosted database showed the unavailable-link message for a deliberately invalid link with no developer controls or uncaught page errors.
- ESLint, TypeScript, a frozen dependency install and the default Next.js Turbopack production build passed. A second production build used the existing local BriefReady configuration. The audit reported zero known vulnerabilities. A staged credential scan and a scan of 32 browser assets and prerendered outputs found no configured server credentials.
- Production-mode HTTP checks returned 200 for the homepage and health endpoint, 403 for a foreign-origin analysis request, 400 for invalid analysis input and 401 for unauthenticated workspace data.
- The fresh hosted two-account handoff awaits sign-in to both disposable QA identities. Production HTTPS callbacks and email delivery await an approved deployment target. No customer sessions were observed.
