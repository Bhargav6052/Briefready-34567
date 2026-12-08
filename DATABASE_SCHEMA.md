# Physical schema in supabase/migrations

The private br schema stores one personal workspace per owner. Workspace membership gives no implicit project access. Project membership keys pair project and user. Invitations hold only a digest, expiry and permitted role. Profiles include preferences and pending deletion time. Consent records are append-only through the API.

The project draft holds the working brief, notes and editor state. Sources use stable project-local ordinals. Attachments reference source text. Questions are unique by project and wording. Responses reference a question and immutable source in that project. Requirements carry a proposal state, category, exact quote or manual annotation, evidence reference and blocker. Acceptance criteria and exclusions are requirement categories. Dependencies use two same-project foreign keys. Deliverables are ordered tasks. Requirement history records changes.

Versions freeze notes and requirements with parent and restoration references. Restoration appends a version. Approvals are unique by version and side and by version and actor. Assessments record reviewer, category and reviewed revision. Scope proposal decisions leave draft content unchanged. Events record actor and operation. Conversation sessions, messages and AI usage are reserved for future integrations.

RLS is enabled on every private table. No direct application write grants exist. Membership read policies provide additional isolation. The validated public function delegates to a restricted core. See README.md for migration order. Only the core was exercised locally against PostgreSQL. Neither migration was applied remotely.

---

## Earlier milestones and design notes

The current implementation above supersedes earlier status statements and proposed designs below.

# BriefReady database design

## Status

Logical schema for review only. No Supabase project was accessed, no migration has been applied, and no database credentials are configured. Physical migration files and verified RLS policies belong to Milestone 3.

## Conventions and invariants

- PostgreSQL UUID primary keys; `created_at`/`updated_at` are UTC timestamps; all tenant-owned records carry `workspace_id` and, where applicable, `project_id`.
- Use composite foreign keys including tenant IDs where they prevent cross-workspace references. Index membership lookups and foreign keys.
- All tenant tables in an exposed schema enable RLS. Deny by default; policies are role-specific. Add SQL authorization tests for owner, each participant role, non-member and anonymous sessions.
- `sources` and accepted `client_responses` are immutable source records. Corrected input creates a new source/response with a link to the prior record.
- Approved requirements and brief versions are immutable. Revisions create proposals and a new version in a transaction; approvals bind exact version and content hash.
- AI-derived requirements are never `confirmed` automatically. Each `confirmed`/`unclear` extraction links to an exact quote in a source and has a human verification state.
- Guest drafts live in IndexedDB, not these tables, until an explicit transfer to an account.

## Entities

| Entity | Important fields and relationships |
| --- | --- |
| `profiles` | `id` references `auth.users`; display preferences and account lifecycle state. No authorization based on mutable user metadata. |
| `workspaces` | `id`, `name`, `created_by`, timestamps. One user may own or join many workspaces. |
| `workspace_memberships` | `workspace_id`, `user_id`, role (`owner`, `developer`, `client`, `reviewer`, `read_only`), status, invited/accepted timestamps; unique workspace/user. |
| `projects` | workspace, creator, title, domain, current approved version ID, lifecycle state. |
| `project_memberships` | project/user plus role and status; role may narrow workspace permissions, never widen them. |
| `sources` | project, kind (`client_message`, `document`, `conversation`), immutable original text/hash, author, consent/reference, received time, optional parent source. Binary data stays in private Storage. |
| `source_attachments` | source, private object key, detected MIME, byte size, SHA-256, parser state; never a public URL. |
| `requirements` | project, category, statement, status (`proposed`, `confirmed`, `unclear`, `rejected`, `superseded`), client-intent state, developer-feasibility state, current flag, provenance. |
| `requirement_evidence` | requirement, source, exact quote, character offsets, validation result; FK guarantees source belongs to same project. |
| `requirement_proposals` | requirement/project, proposed operation, prior/proposed statement, source/evidence, author (`ai`, `client`, `developer`), status and reviewer. AI proposals cannot approve themselves. |
| `requirement_dependencies` | source/target requirement IDs, relation, state (`suggested`, `confirmed`), provenance; no automatic dependency inference accepted as fact. |
| `clarification_questions` | project, prompt, reason, topic, priority factors, state, dedupe key, created from requirement/source. |
| `client_responses` | question, immutable response, source ID, responder, response time, disposition (`answered`, `deferred`, `skipped`). |
| `conversation_sessions` | project, provider, language, consent record, status and start/end; no raw audio by default. |
| `conversation_messages` | session, speaker, transcript text, transcript correction link, timestamp, retention state. |
| `brief_versions` | project, monotonically increasing version, immutable structured snapshot and hash, author, created time, parent version. Unique project/version. |
| `scope_changes` | project, base version, proposed version/diff, reason, proposer, state, evidence; immutable after decision. |
| `approvals` | project/version/change, actor, role, decision, comments, timestamp; unique actor/version/decision binding. Client intent and developer feasibility approvals are distinct. |
| `readiness_assessments` | project/version, rule-set version, category results, blockers, unresolved decisions, next actions and assessed time. Readiness is not AI confidence. |
| `invitations` | workspace/project, normalized recipient, role, token hash, expiry, revocation, acceptance. Never store reusable raw tokens. |
| `consent_records` | actor or guest session, purpose/provider, disclosure version, decision, timestamp, revocation. |
| `audit_events` | workspace/project, actor, action, target, timestamp, minimal non-sensitive metadata; exclude source text/audio/secrets. |
| `ai_usage_records` | project or guest session reference, provider/model, token/cost estimates, outcome, latency, timestamps; no prompt or completion content. |
| `user_preferences` | user ID, language, accessibility and notification preferences; no authorization claims. |

## Key transaction boundaries

1. Accept proposal: verify project role and expected base version; lock project/version row; insert approved version snapshot and approval; mark proposal accepted; update current pointer; append audit record; commit atomically.
2. Resolve conflict: preserve both source records and create a clarification question/proposal; never overwrite the approved requirement.
3. Respond to question: insert immutable response/source; resolve only the exact question if the answer addresses it; create linked proposals; recalculate readiness against the current version.
4. Delete project: authorize owner, revoke membership/invitations, delete private objects and dependent rows according to documented retention behavior, and record completion only after all required deletions succeed.

## Indexes and integrity

Add indexes for `(workspace_id, project_id)`, membership `(user_id, status)`, project chronological listing, source lookup by project/time, requirement status/category, unanswered questions by priority, versions by project/version, active invitations by token hash/expiry, and audit history by project/time. Use check constraints for enum/state values, nonnegative sizes/priorities, and hashes. Prefer `RESTRICT` on immutable historical references; deletion lifecycle is explicit rather than accidental cascade.
