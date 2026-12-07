# Operations baseline

No hosted service is operating yet. The only current health surface is `GET /api/health`, which confirms that the web process can answer and does not assert database, Auth, worker, AI or voice readiness.

Before public operation, add dependency-aware readiness, privacy-preserving error/latency metrics, provider and cost alerts, backup/restore drills, incident ownership, rollback and credential rotation procedures. Logs must exclude client source content, transcripts, raw audio, tokens and provider response bodies.
