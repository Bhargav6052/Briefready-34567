# BriefReady · Clear before you build

Round 3 development: see [repository audit and prioritized roadmap](ROUND3_AUDIT.md) and [test results and remaining release gates](ROUND3_TEST_RESULTS.md). Core access remains account-free. Run `pnpm test:round3` with a local server on port 3001 for deterministic guest and failure-recovery browser checks; its AI responses are test doubles.

Guest work runs locally. The development workspace can connect to the existing dedicated BriefReady Supabase project. See PROGRESS.md and TEST_RESULTS.md for verified coverage.

Use Node 24 and pnpm 11.25. Install with `pnpm install --frozen-lockfile` and start with `pnpm dev --hostname 127.0.0.1 --port 3001`. Open [guest projects](http://127.0.0.1:3001/projects) or [your account](http://127.0.0.1:3001/account). Use the same origin for saved guest data.

## Connecting a dedicated development project

1. Confirm the target is an empty, owner-approved BriefReady project. Keep other projects isolated. Review the SQL files in supabase/migrations and apply in timestamp order through Supabase migrations. The first creates private records and restricted business operations. The second installs pg_jsonschema in extensions and exposes the validated RPC. Keep br outside exposed schemas. Verify migration history, grants, security advisors and a signed-in read before using real data.
2. Under Authentication, enable email/password, email confirmation and a minimum password length of ten. Set Site URL to `http://127.0.0.1:3001`. Allow exactly `http://127.0.0.1:3001/account` and `http://127.0.0.1:3001/recover` for local redirects. Use separate exact HTTPS URLs for any future hosted environment. Local CLI defaults are in supabase/config.toml.
3. From Project Settings, copy the project URL and modern publishable key into the ignored .env.local fields NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Set APP_ORIGIN to the exact local origin without a trailing slash. Restart Next after changes. No Supabase privileged key is required. Optional Gemini features use GEMINI_API_KEY on the server.
4. Verify registration, same-browser email confirmation, reset and delivery using dedicated test inboxes. Run the two-account workflow described in TEST_RESULTS.md. Check manual deletion requests in br.profiles before inviting users.

See API_CONTRACT.md, DATABASE_SCHEMA.md, SECURITY.md, PRIVACY_DATA_MAP.md and LIMITATIONS.md. Run pnpm typecheck, pnpm lint, pnpm test, pnpm audit and pnpm build --webpack. With Chrome and the server running, pnpm test:browser refreshes QA screenshots.
