# Current limitations

Cloud workflows require a dedicated Supabase project. Account pages display the configuration blocker locally. The hosted schema wrapper, live sign-in, email, restoration, collaboration and sign-out remain unverified. Browser screenshots show guest work only.

Only bounded text attachments are supported through private database records. No Storage bucket, PDF or DOCX parser, automatic invitation email, AI analysis, live voice or readiness scoring is enabled. Deletion requests need manual handling. Guest transfer is a one-time copy. Duplicate question wording, oversized drafts and stale revisions are rejected. Some actions remain visible to restricted roles and can be refused on save. Open tabs need refresh for collaborators' changes. Version decisions cover notes and requirements. Deliverables, source history and readiness reviews remain separate. No public deployment occurred.

---

## Earlier milestones and design notes

The current implementation above supersedes earlier status statements and proposed designs below.

# Frontend boundaries

Guest data lives in this browser profile and origin. Other profile users can see it. Storage eviction, clearing data or losing the device can remove it. Export before leaving. Only explicitly saved edits persist. Concurrent stale saves require reload. JSON export has no import yet.

Views are perspectives anyone can switch. Decisions and snapshots are local records without verified identity, transactional server approval, restoration or tamper protection. Snapshots cover notes and requirement state only. A quote match proves wording only. Conflict flags, prioritization and review are manual. Checklist prompts follow unconfirmed categories. Applicability, completeness scoring and AI discovery are pending.

Accounts, password recovery, cloud storage, invitations, email, document parsing, secure links, voice and external AI are disconnected. Voice stays offline. Language choices are preferences. No verified language support. Contact has no published address. Legal copy needs owner review. No deployment or production readiness claim.
