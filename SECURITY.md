# Milestone 3 controls

Only a publishable key is used. Passwords go directly to Supabase. Browser-managed sessions are accessible to same-origin JavaScript, so XSS prevention and trusted devices matter. Callbacks exchange PKCE codes in the initiating browser. No caller-controlled return destination is accepted. Sign-out is local to the session. The API checks verified identity and SQL requires a matching active Auth session. Private responses prohibit caching. Request logging is disabled in Next development. Operational warnings contain operation and timeout only.

| Project role | Allowed actions |
| --- | --- |
| Reader | Read and export |
| Reviewer | Also record category reviews and propose scope changes |
| Client | Also record sources and clarification activity and approve client intent |
| Developer | Edit draft, evidence and versions, restore and approve feasibility |
| Owner | Edit, review, manage membership, decide changes, archive or delete, approve either side |

All members can read project evidence. One account cannot approve both sides of a version. Approvals record account identity and do not establish legal signatures. Editor perspectives grant no privileges. Unauthorized mutations fail in the database. A link grants its assigned role to the first verified account that redeems it within 48 hours. Share privately and revoke unused links. The fragment stays outside HTTP request paths.

Before production, validate hosted grants, Auth callbacks, rate limits, email delivery, session revocation, browser security policy, backup retention and operator deletion procedures. No production security sign-off has occurred.

---

## Earlier milestones and design notes

The current implementation above supersedes earlier status statements and proposed designs below.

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
