# Operations baseline

The web application has not been published. Its process health endpoint is `GET /api/health`, which confirms that the web process can answer and does not assert database, Auth, worker, AI or voice readiness.

Before public operation, add dependency-aware readiness, privacy-preserving error/latency metrics, provider and cost alerts, backup/restore drills, incident ownership, rollback and credential rotation procedures. Logs must exclude client source content, transcripts, raw audio, tokens and provider response bodies.

## Hosted development status

The dedicated Supabase project is active for development. The application runs locally. QA accounts and synthetic projects from earlier handoff tests are retained for inspection. The transient fixture credential file was removed after that test. Document owner approval before deleting retained QA records or provisioning new infrastructure.

Monitor unexpected authentication failures, project permission violations, repeated provider outages and dependency advisories. Review rate limit counters and errors without capturing private payloads. See DEPLOYMENT.md for restore and rollback gates.
