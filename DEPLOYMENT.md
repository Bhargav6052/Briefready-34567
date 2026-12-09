# Deployment and rollback

BriefReady runs locally on port 3001 and uses the dedicated development Supabase project in Tokyo. Public hosting, domain, production credentials and production data policy await owner approval.

## Candidate build

In Vercel, use the existing GitHub repository root, the Next.js framework preset, Node 24, and the pnpm version pinned in `package.json`. Use `pnpm install --frozen-lockfile` and `pnpm build`. Serve the same build locally with `pnpm start`. Run the Frontend checks workflow for lint, tests, build and TypeScript. Confirm public assets include the voice input worklet. Connect Git and enable deployment only after approval because connecting a production branch can publish it.

Set `APP_ORIGIN` to the exact HTTPS application origin, without a trailing slash. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for the dedicated BriefReady project at build time. Store `GEMINI_API_KEY` only in the server secret store. Set `GEMINI_MODEL=gemini-3.5-flash`, `AI_PRIMARY_PROVIDER=gemini`, `AI_FALLBACK_PROVIDER=none`, `AI_ALLOW_PAID_MODELS=false`, and `APINEX_ENABLED=false`. The web app requires no Supabase service role or database password. Scope any preview environment to its own exact origin and Auth allowlist entries.

## Auth and database checks

Set the production Auth site URL and explicitly allow its `/account` and `/recover` HTTPS callbacks. Keep email confirmation enabled. Verify delivery, PKCE redemption, password recovery and role isolation using disposable identities before onboarding customers. Keep application tables in the private schema and expose only reviewed RPCs. Reconcile migration history before applying changes. Keep development fixtures separate from production data.

Verify the generated `/interview#…` and `/account#…` links on the chosen HTTPS hostname. The anonymous interview permits one submission against a frozen question list. Approval links require a verified account. Keep capability fragments out of logs and analytics. [Supabase redirect URL documentation](https://supabase.com/docs/guides/auth/redirect-urls)

## Prelaunch gates

- Confirm the approved hosting target, data region, notification owner and recovery contact.
- Confirm the intended use qualifies for the authorized plan. Vercel restricts Hobby to personal or non-commercial use. [Vercel Terms of Service](https://vercel.com/legal/terms)
- Verify the 60-second analysis function allowance on the chosen hosting configuration. The analysis provider budget is 50 seconds, including retry and repair. [Vercel function duration documentation](https://vercel.com/docs/functions/configuring-functions/duration)
- Add durable abuse protection for public AI and token routes before unrestricted traffic. Same-origin checks, two active analyses per process, cooldowns and request limits are process-local controls. An external client can supply an Origin header, and requests on separate instances do not share counters.
- Baseline sign-in denials, route errors, throttling, provider timeouts and latency. Keep request content, credentials and transcripts out of diagnostic events.
- Verify HTTPS, frame protection, safe redirects and secret scanning. Review any hosting platform's client IP trust rules before relying on them.
- Verify the full two-account workflow and public health check. Health confirms process availability. It makes no dependency-readiness claim.

## Backups and rollback

Confirm the provider plan's backup availability and retention. Take an approved protected export before schema changes and verify restoration to an authorized isolated destination. Record schema versions, deploy revision and verification results. Agree a recovery point and recovery time before storing customer work.

If a release fails, roll back application code to the last verified compatible build and disable affected new UI or routes as needed. Prefer forward database fixes for already-applied migrations. Keep historical approvals and evidence intact. Restore from backup only under an approved recovery plan with verified backup integrity and an explicit decision about newer writes.
