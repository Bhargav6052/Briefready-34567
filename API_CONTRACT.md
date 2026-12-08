# Implemented API

GET /api/health checks the process only. POST /api/v1/{operation} accepts same-origin application/json and a Supabase bearer token. Requests are limited to 900,000 bytes and a 12 second application deadline. Responses are private and uncached. Errors contain an error string. Status codes include 400 invalid input, 401 authentication, 403 denial, 409 conflict, 415 media type, 422 rejected mutation and 503 unavailable or uncertain outcome.

| Operations | Contract |
| --- | --- |
| account, profile, consent, deletion | Read profile, update name and language, record preference or request manual deletion |
| list | Search by name with a zero-based page. Row 21 signals another page |
| create, get | Supply id and project to create. Read by id |
| save | Supply id, revision, project and optional filename. Saves requirements, evidence, questions, answers, deliverables, brief and appended snapshots |
| archive, delete | Owner supplies id and revision. Archive also takes archived |
| invite, join, revoke, role, remove | Create a role link, consume its token, revoke by invitation ID or manage a member by user ID |
| approve, restore | Supply id, revision and zero-based version n. Approval also takes side |
| review, propose, decide | Record a category decision, propose text or decide a proposal. Review and decide require revision |

See src/lib/contracts.ts for exact payloads and responses. Project reads include membership, evidence identifiers, review state and version decisions. Downloaded JSON excludes the raw invitation token. Auth registration, verification, recovery, sign-in and sign-out use the Supabase SDK. There is no invitation email endpoint.

---

## Earlier milestones and design notes

The current implementation above supersedes earlier status statements and proposed designs below.

# BriefReady API contract

## Status and common rules

This is the planned contract, not a claim that these routes exist. The only implemented endpoint in Milestone 1 is `GET /api/health`. Product APIs use `/api/v1`; Next.js Route Handlers provide the transport. Supabase Auth owns registration, email verification, sessions and password recovery; application routes never accept passwords.

- JSON is UTF-8. Validate all bodies and query parameters with Zod.
- Registered requests require a valid session and a project/workspace role check on the server; RLS is a second enforcement layer.
- Use cursor pagination, stable resource IDs, `If-Match`/expected version for scope mutations, and idempotency keys for retried create/analysis operations where needed.
- Do not log request bodies, source text, transcripts, access tokens, provider responses, or signed URLs.
- Bound request sizes and execution time. Uploads use private storage with short-lived authorized upload/download paths and verified MIME, size, and file extraction limits.

## Error envelope

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request could not be processed.",
    "request_id": "opaque-correlation-id",
    "details": [{"field": "source.text", "issue": "Required"}]
  }
}
```

Use stable codes, safe user messages, and appropriate HTTP statuses: 400/422 validation, 401 unauthenticated, 403 unauthorized, 404 absent or inaccessible resource, 409 version/state conflict, 413 payload limit, 429 abuse/usage limit, 502/503 provider/dependency failure, 500 unexpected error. Never reveal whether a foreign project exists.

## Planned route groups

| Method and route | Purpose and authorization |
| --- | --- |
| `GET /api/health` | Implemented process health only; no credentials or dependencies queried. |
| `POST /api/v1/guest/analysis` | Explicitly consented, bounded, transient source analysis; no account persistence. Rate and cost limited. |
| `GET,POST /api/v1/projects` | List/create projects for authorized workspace members. |
| `GET,PATCH,DELETE /api/v1/projects/{projectId}` | Read, edit metadata, or delete under project role policy. |
| `POST /api/v1/projects/{projectId}/sources` | Add immutable text source or register bounded upload. |
| `POST /api/v1/projects/{projectId}/analysis` | Create a bounded analysis job; require external-processing consent and idempotency key. |
| `GET /api/v1/projects/{projectId}/requirements` | List requirements and evidence with filters/pagination. |
| `POST /api/v1/projects/{projectId}/proposals` | Add model/client/developer proposal; never directly mutate accepted scope. |
| `POST /api/v1/projects/{projectId}/questions/{questionId}/responses` | Append immutable response, source and linked proposals. |
| `GET /api/v1/projects/{projectId}/versions` | List immutable brief versions. |
| `POST /api/v1/projects/{projectId}/changes` | Propose scope change against a base version. |
| `POST /api/v1/projects/{projectId}/changes/{changeId}/decision` | Accept/reject with role-specific approval and optimistic version check. |
| `POST /api/v1/projects/{projectId}/readiness` | Compute transparent rules against an identified version. |
| `POST /api/v1/projects/{projectId}/voice-sessions` | After microphone consent, issue short-lived provider session authorization; no permanent key to browser. |
| `POST /api/v1/projects/{projectId}/exports` | Export approved data in a supported format; secure response and audit. |
| `POST /api/v1/projects/{projectId}/invitations` | Owner/developer-authorized role invitation with expiry and revocation. |
| `GET,POST /api/v1/privacy/requests` | Read or create data export/deletion requests; report completion only after fulfillment. |

## Analysis request and response shape

Request includes `sourceId`, an explicitly selected `mode`, and a bounded context window of relevant approved facts, unresolved questions and recent messages. The client cannot mark model output confirmed. Response candidates include category, statement, status, and evidence `{sourceId, quote}`. The server resolves source IDs and validates exact quote inclusion before returning candidates. Unknown sources, invalid quotes or invalid schemas fail closed; valid quote matching still requires human review for semantic correctness.

## Version and approval rules

Every proposal includes `baseVersionId`; a stale version returns 409 with the current version identifier. An accepted change creates a new immutable snapshot and approval rows in a single transaction. Client confirmation and developer feasibility use distinct approval records and permissions. Rejection preserves proposal and reason in history.

## Milestone 2

Guest operations are local IndexedDB actions. No additional HTTP product endpoints shipped.
