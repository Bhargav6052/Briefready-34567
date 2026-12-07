# Security baseline

This document records the initial design and does not claim a security audit.

- Secrets belong in ignored server-only environment configuration or a host secret manager. `NEXT_PUBLIC_` is reserved for Supabase URL/publishable key only. Do not put service-role/database/provider keys in browser code.
- Authenticate and authorize every project API on the server. Use database RLS as a separate tenant boundary; never treat opaque IDs as permissions.
- Treat user text, documents, transcripts, model output and imported references as untrusted. Validate input/output, use bounded parsers and context, prevent unsafe rendering, and do not let a model execute tools or mutate approved scope.
- Record evidence quotes and validate exact source membership deterministically; semantic support requires human review.
- Enforce upload limits, MIME/content validation, private storage and expiring access. No uploads are implemented yet.
- Avoid sensitive content in logs, analytics and traces. Do not retain raw audio by default.
- Add abuse limits, cost caps, security headers, dependency review, RLS tests, permission tests and incident procedures before release.

## Current checks

No security tests or external service configuration have run in Milestone 1. RLS, auth, upload security, provider handling and deletion behavior remain design requirements only.

## Milestone 2

Browser storage is a single local trust boundary. React renders project content as text. Local role switches provide no authorization. Keep provider access disabled until server controls exist.
