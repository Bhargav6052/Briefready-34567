# Deployment status

No deployment target, domain, cloud resource, database project, billing, secret or production environment has been configured. Public deployment requires owner approval in accordance with `BUILD_SPEC.md`.

## Local foundation

Node 20.9+ and pnpm 11.25 are required. Once dependencies are installed, use `pnpm dev`, `pnpm build`, and `pnpm start`. `.env.example` contains names only; no credential is present. The app shell does not require external services.

## Future deployment constraints

- Vercel is a possible web host after owner approval. Function time and payload sizes are bounded; design uploads around private object storage and bounded parsing.
- A future live voice connection must use a verified provider architecture and short-lived credentials. If it requires a durable relay, choose and cost-review suitable persistent infrastructure first.
- Configure separate development/staging/production resources, migration gates, HTTPS, headers, backups, monitoring, rollback and health/readiness semantics before launch.
- Never apply a database migration remotely until target identity, backup, migration diff, RLS and rollback are reviewed.
