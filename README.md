# BriefReady · Clear before you build

Milestone 2 is a local guest frontend. Start with Node 24 and pnpm 11.25. Run `pnpm install --frozen-lockfile` and `pnpm dev --hostname 127.0.0.1 --port 3001`. No credentials required.

Open http://127.0.0.1:3001/new to capture a project. Keep using the same browser profile and origin for saved drafts. Export from Settings. See LIMITATIONS.md before entering data.

Run pnpm typecheck, pnpm lint, pnpm test and pnpm build sequentially. With Chrome installed and the local dev server running on 3001, pnpm test:browser uses an isolated profile and replaces the QA screenshots in docs/. See TEST_RESULTS.md, ARCHITECTURE.md and BUILD_SPEC.md for verification, design and future scope.
