# Current data flows

Guest projects remain in origin-specific IndexedDB. The account page reads local titles on device. Copy requires explicit confirmation, preserves the local original and clears unverifiable guest decisions even in copied snapshots. The same project ID prevents repeated creation or silent overwrites. After an interruption, reopen the account list before retrying. Copies diverge independently.

Account projects send content to Supabase through Next. Members can export current project data including sources, answers, versions and decisions. Plain UTF-8 .txt evidence up to 64 KiB is stored as private database text. Downloads are constructed on the authorized device. There is no public object URL. PDF, DOCX, audio and external model processing are unavailable.

Source and answer provenance identifies the recording account, including the importer of guest material. Version history and requirement changes persist until project deletion. Archive and membership removal retain the project. Owner deletion cascades through project records. Existing downloads, clipboard copies, local drafts and provider backups have independent lifetimes. Account deletion records a pending request for manual identity and ownership review. It sends no notification and erases nothing immediately. Profile and consent history are downloadable. No automatic retention period or live deletion service is configured.

---

## Earlier milestones and design notes

The current implementation above supersedes earlier status statements and proposed designs below.

# Privacy and data map

## Planned flows

| Data | Source | Planned location | External processing | Current implementation |
| --- | --- | --- | --- | --- |
| Guest draft text | User input | Browser IndexedDB | None unless user explicitly starts AI analysis and consents | Not implemented |
| Registered project/source text | Authorized participants | Dedicated Supabase PostgreSQL | Gemini only after clear consent and bounded context selection | Not implemented |
| Uploaded PDF/DOCX/TXT | User upload | Private Supabase Storage with metadata in Postgres | Extracted text only after explicit processing consent | Not implemented |
| Voice transcript | Consenting participant | Project conversation record per retention choice | Voice provider processes live audio; provider to be validated | Not implemented |
| Raw voice audio | Microphone | Not retained by default | Live provider only after microphone consent | Not implemented |
| Operational logs | Application | Privacy-minimized monitoring | Hosting provider | Health route only; no custom logging |
| AI usage/latency | Provider request metadata | Minimal usage records | Model provider | Not implemented |

## User controls to implement

External AI consent, microphone consent, transcript retention, project export/deletion, account deletion and guest-to-account transfer approval. An acknowledgement or queued request is not a completed deletion/export. Legal policy text and operator identity require owner review before publication.

## Milestone 2 update

The earlier table describes the foundation. Guest text, decisions, answers, snapshots and language preferences now persist in IndexedDB until erased or evicted. Project identifiers appear in local request URLs. Export and clipboard copies leave browser storage at user direction. No external processing is connected.
