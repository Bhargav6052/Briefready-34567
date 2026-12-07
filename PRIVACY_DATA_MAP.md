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
