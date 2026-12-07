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
