# BriefReady

**Clear before you build.**

BriefReady is a project discovery and scope-management product. It helps clients and developers turn incomplete requests into evidence-backed, human-approved briefs.

## Current status

Milestone 1 foundation only. The Next.js application shell and health endpoint exist. Guest discovery, project persistence, authentication, Gemini analysis, voice, ScopeLock, ReadyCheck, export, collaboration, and deployment are not implemented.

## Local setup

Requirements: Node.js 20.9 or later and pnpm 11.25.0. Copy `.env.example` to `.env.local` only when configuring local services; the foundation boots without credentials.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000. `GET /api/health` reports application-process health only; it does not check external services.

## Engineering references

- Product requirements: [BUILD_SPEC.md](BUILD_SPEC.md)
- Architecture: [ARCHITECTURE.md](ARCHITECTURE.md)
- Database design: [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)
- API contract: [API_CONTRACT.md](API_CONTRACT.md)
- Progress and acceptance criteria: [PLAN.md](PLAN.md), [PROGRESS.md](PROGRESS.md)
- Security and privacy: [SECURITY.md](SECURITY.md), [PRIVACY_DATA_MAP.md](PRIVACY_DATA_MAP.md)

See `LIMITATIONS.md` and `TEST_RESULTS.md` for the current evidence boundary. No production deployment or live AI call has been performed.
