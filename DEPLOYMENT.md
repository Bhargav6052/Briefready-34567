# Deployment and rollback

BriefReady runs locally on port 3001 and uses the dedicated development Supabase project in Tokyo. Public hosting, domain, production credentials and production data policy await owner approval.

## Candidate build

Use Node 24, pnpm 11.25, `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build --webpack`. Serve with `pnpm start`. Confirm public assets include the voice input worklet. Keep generated files and secrets out of Git.

Set `APP_ORIGIN` to the exact HTTPS application origin. Set the matching project URL and modern publishable key as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Store `GEMINI_API_KEY` only in the server secret store. Use verified `GEMINI_MODEL` and `GEMINI_LIVE_MODEL` values and keep APInex and paid routing disabled until the owner verifies eligibility. No Supabase service or database key is required by the web application.

## Auth and database checks

Set the production Auth site URL and explicitly allow its `/account` and `/recover` HTTPS callbacks. Keep email confirmation enabled. Verify delivery, PKCE redemption, password recovery and role isolation using disposable identities before onboarding customers. Keep application tables in the private schema and expose only reviewed RPCs. Reconcile migration history before applying changes. Keep development fixtures separate from production data.

## Prelaunch gates

- Confirm the approved hosting target, data region, notification owner and recovery contact.
- Check hosted runtime deadlines for Gemini requests, durable abuse protection for public AI and token routes, and provider quotas.
- Baseline sign-in denials, route errors, throttling, provider timeouts and latency. Keep request content, credentials and transcripts out of diagnostic events.
- Verify HTTPS, frame protection, safe redirects and secret scanning. Review any hosting platform's client IP trust rules before relying on them.
- Verify the full two-account workflow and public health check. Health confirms process availability. It makes no dependency-readiness claim.

## Backups and rollback

Confirm the provider plan's backup availability and retention. Take an approved protected export before schema changes and verify restoration to an authorized isolated destination. Record schema versions, deploy revision and verification results. Agree a recovery point and recovery time before storing customer work.

If a release fails, roll back application code to the last verified compatible build and disable affected new UI or routes as needed. Prefer forward database fixes for already-applied migrations. Keep historical approvals and evidence intact. Restore from backup only under an approved recovery plan with verified backup integrity and an explicit decision about newer writes.
