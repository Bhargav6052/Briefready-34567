# BriefReady final roadmap

**Product objective**
Build understanding before you build software. Capture client intent before development, manage expectations as scope changes, and verify agreed deliverables at handoff.

## Current release priorities · 9 December 2026

1. Keep direct Gemini 3.5 Flash within its free-tier budget. Respect provider cooldowns and keep the manual brief usable during quota exhaustion.
2. Verify Describe → Clarify → Review in a guest browser, including editable wording, clipboard copy, Markdown export and refresh. Repeat the hosted handoff with both disposable QA accounts when sign-in is available. Check interview submission, project isolation and version-bound independent approvals in that run.
3. Check first-use friction with the current interface. Track synthetic browser time to a useful AI brief separately from first-time customer observation.
4. Prepare the Vercel configuration in [Deployment and rollback](DEPLOYMENT.md). A public launch requires owner authorization, a plan suitable for the intended use, production callback verification and durable abuse protection. Keep voice, additional providers and diagram generation outside this release's critical path.

## Product direction · three-stage workspace

Describe the project, clarify what matters, then review and agree. The default workspace keeps the live brief next to the current step. Project history, visual proposals, voice and technical tools remain available through context and disclosure. Invite account-free respondents for clarification and use verified accounts for independent agreement.

Measure consent and submit interactions, elapsed time to genuine AI output, and completion of review and export. Treat automated runs as engineering evidence. Recruit first-time participants for usability findings before public launch. Prioritize fixes that reduce effort or prevent misunderstandings before expanding features.

## Milestone order

1. Close the evidence-first client–developer loop in the existing editor. Link testable criteria and verification evidence to immutable scope. Verify identity-bound review, independent approvals, and readiness end to end.
2. Improve ongoing change management and simplify the account, interview and project experience.
3. Extend advanced visuals and voice only after the core collaboration acceptance tests pass.
4. Prepare production controls, deploy to an approved target, and validate with real client–developer pairs.

| Area | Current evidence | Dependencies and remaining work | Acceptance criterion |
| --- | --- | --- | --- |
| BriefBrain AI | Verified Gemini 3.5 Flash, exact quotes, prioritized questions, explicit draft import and reload | Carry relevant accepted context into follow-ups, measure extraction quality and preserve provider-independent routing | A guest can create, edit and export an evidence-backed brief without registration. Explicit, unclear, missing and proposed content stay distinguishable |
| Secure client interviews | Hosted single-use submission, expiry, revocation, replay denial and review import verified | Identity-bound review passed in independent sessions. Add adaptive question sets | A client can answer a scoped interview without an account. Verified approval uses the intended signed-in identity. Links never grant anonymous project access |
| Alignment Engine | Role-gated statements, evidence-backed report, and two-sided confirmation implemented. Hosted developer statement persisted | Hosted two-account resolution passed. Snapshot confirmed resolutions with scope | Independent interpretations, differences and decisions remain traceable to requirements and agreed scope |
| Communication Bridge | Both Gemini directions passed in Chrome with editable drafts | Validate with real client and developer feedback | Technical notes become accessible language, vague feedback becomes actionable questions, and drafts need review |
| Acceptance criteria | Hosted snapshot freeze, failed check, retest history and refresh verified | Approved hosted handoff passed. Expand coverage for complex criteria sets | A reviewer can trace each measurable check to a specific requirement and version. Later edits cannot change earlier verification |
| ScopeLock | Immutable history, restoration and separate role approvals tested locally | Hosted independent approval and immutable history passed. Improve change impact review | Two eligible people approve the same version independently. Later edits do not silently inherit approvals |
| ImpactLens | Hosted version comparison shows direct field changes and potential downstream impact. Cycles, removed links and exclusions are tested | Add review and follow-up for identified impact. Estimates remain developer-authored | Reviewers can trace affected requirements and distinguish potential impact from a developer's estimate |
| Decision Ledger | Searchable recent append-only entries with an entry-type filter | Add pagination and version filtering | Historical decisions stay accessible with actor, date and affected requirement |
| Responsibility Matrix | Current assignment summary and historical entries are available in ReadyCheck | Add structured responsibility types and due dates | Each obligation has visible ownership and assignment history |
| ReadyCheck | Version-bound verification and readiness denial verified in hosted Chrome | Positive ready state verified after two independent approvals and a recorded retest | Open critical blockers, missing approvals or unmet checks prevent a ready verdict, with visible reasons |
| VisualScope | Structured editable diagrams, wireframes and persistent hosted reviews. Linked requirement changes flag affected versions | Run the two-account regression on the new build and broaden practical model quality tests | A reviewer can inspect a wireframe, sitemap or journey proposal and trace decisions to requirements |
| BriefVoice AI | Genuine Gemini 4 Live streaming with tested automatic and manual synthetic speech turns, consent and scoped interview entry | Verify live interview voice, physical microphones, interruption quality and human multilingual conversations | Optional consented conversation and corrected transcript integrate with evidence. Text fallback remains available |
| Optional APInex provider | Documentation reviewed, credential-free synthetic request returned 403 | Verify a genuinely no-charge authenticated tier with synthetic content before activation | Explicit opt-in plus privacy and zero-paid routing controls. Direct Gemini remains available |
| Premium UI/UX | Existing responsive project tabs and browser regressions | Improve layout, terminology, keyboard navigation, contrast and error states as each workflow changes | First-time clients can complete a review on mobile with clear next actions and no extra dashboard |
| Security and privacy | RLS, private data, signed-in roles, scoped capabilities and hosted advisors | Add durable limits, retention and deletion handling. Review password protections, dependency advisories and audit coverage | No cross-tenant disclosure, unapproved AI sharing, credential exposure or silent evidence changes |
| Comprehensive testing | Unit, isolated PostgreSQL, production build, Chrome and hosted checks exist | Independent multi-account handoff passed. Add password recovery completion, concurrency tests and accessibility coverage | Passing repeatable tests and synthetic hosted workflows with honest gaps |
| Production deployment | Local site, dedicated database and candidate launch runbook | Verify destination, redirects, durable quotas, monitoring, backup restoration and rollback. Public deploy requires owner authorization | HTTPS website passes smoke tests, callbacks, isolation and recovery |
| Customer validation | No real customer acceptance recorded | Recruit consented client–developer pairs after core tests. Collect usability and alignment feedback | Observe completion of clarification, approval and verification. Record issues and prioritize fixes |

## Workflow references

- [ReqBrief](https://reqbrief.com/how-it-works) informs the interview-to-brief transition.
- [Content Snare](https://contentsnare.com/) informs open requests and revision follow-up.
- [Typeform](https://www.typeform.com/) informs focused, low-friction question flow.
- [HoneyBook](https://www.honeybook.com/) informs continuity from intake to project work.
- ScopePilot remains an unverified reference. Keep all workflows in BriefReady's existing visual system.

## Per-feature engineering cycle

1. Inspect existing behavior.
2. Identify the missing outcome.
3. Plan the smallest compatible change.
4. Integrate the UI, service and data model as needed.
5. Run targeted automated tests.
6. Exercise the real browser workflow.
7. Debug observed failures.
8. Verify security and data integrity.
9. Update the acceptance and test records.
10. Commit the verified change with available demo evidence.

[Acceptance record](ACCEPTANCE.md) · [Test evidence](TEST_RESULTS.md) · [Limitations](LIMITATIONS.md)
