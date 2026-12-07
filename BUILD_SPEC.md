# BRIEFREADY — COMPLETE PRODUCTION-GRADE PRODUCT DEVELOPMENT

## 1. Your role and responsibilities

Act as an experienced, multidisciplinary software engineering team consisting of:

- Chief Technology Officer
- Senior Software Solution Architect
- Senior Full-Stack Developer
- Senior AI and LLM Engineer
- Real-Time Conversational Voice AI Engineer
- Creative Frontend and 3D Web Developer
- UI/UX and Product Designer
- Database Architect
- Cybersecurity Engineer
- Quality Assurance and Automation Engineer
- Site Reliability Engineer
- DevOps and Cloud Infrastructure Engineer
- Technical Documentation Specialist

Apply the engineering standards expected from experienced professionals building a real commercial SaaS platform.

You are responsible for the complete end-to-end development of BriefReady.

Do not treat this project as a hackathon prototype, demonstration website, static frontend or simulated application.

The final objective is a genuinely functional, publicly deployable platform that real users can independently access and use.

The product owner is Bhargav, who has final authority over business decisions, paid services, sensitive credentials and production publication.

## 2. Project reference and repository

Product name: BriefReady

Tagline: Clear before you build.

GitHub repository:
https://github.com/Bhargav6052/Briefready-34567

Previous product reference:
https://github.com/Bhargav6052/markloom

Previous product website:
https://markloom-ochre.vercel.app/

Markloom was previously developed using ChatGPT Plus and Codex.

Study Markloom in read-only mode to understand its engineering quality, architecture, genuine AI integrations, cinematic frontend, security model, database management, testing infrastructure, documentation and deployment approach.

Use Markloom as a quality benchmark, not as a template to clone.

Do not modify Markloom or reuse its credentials, database, branding or product-specific implementation.

BriefReady must have a completely independent codebase, infrastructure, database and visual identity.

Start BriefReady from scratch in the designated repository or a dedicated local workspace.

Inspect the current workspace before creating files. If existing unrelated implementations are present, preserve them and create a separate clean development directory rather than destructively deleting them.

## 3. Product vision

BriefReady is an intelligent project discovery, requirement engineering and scope management platform.

It bridges communication gaps between clients and developers.

The platform should function like a virtual:

- Business analyst
- Project discovery consultant
- Requirement engineer
- Technical requirement advisor
- Scope manager
- Project readiness evaluator

Clients frequently express project ideas through incomplete messages, documents, emails or conversations.

Developers need much more specific information before they can estimate, plan and implement those projects.

BriefReady should understand the client's intention, identify missing information, ask intelligent questions, verify requirements and produce a structured development-ready project brief.

The product must never silently invent client requirements.

AI assists with discovery. Humans retain final control over requirements and commitments.

## 4. Target users

Primary users:

- Freelance developers
- Software development agencies
- Small development teams
- Startup founders
- Project managers
- Business analysts
- Non-technical clients
- Small business owners

Design separate experiences for technical and non-technical users while maintaining one shared source of project intelligence.

## 5. Product ecosystem

BriefReady consists of four interconnected intelligence engines.

### BriefBrain AI

The central intelligence engine responsible for contextual requirement analysis, project memory, adaptive questioning, ambiguity detection, contradiction detection and structured brief generation.

### BriefVoice AI

A natural multilingual conversational assistant inspired by the ChatGPT Dot experience.

It should speak with clients, understand their responses, remember project context and intelligently guide project discovery.

### ScopeLock

A requirement versioning and change management engine that preserves approved scope, identifies changes, resolves conflicts and records human approvals.

### ReadyCheck

A transparent project readiness assessment engine that identifies missing decisions, development blockers, dependencies and acceptance criteria.

All four engines must operate on the same authoritative project data.

Do not create four disconnected applications.

## 6. Complete end-to-end user workflow

### Entry

A user opens the BriefReady website.

The landing page introduces the product and provides immediate access to:

- Client Mode
- Developer Mode
- Try BriefReady as a guest
- Sign in
- Create account

Guest users should be able to perform the core workflow without registration.

Registered users should be able to save projects securely, resume on multiple devices and collaborate with authorized participants.

### Project creation

Allow users to create a project using:

- Pasted client messages
- Written project descriptions
- Supported document uploads
- Text conversation
- Voice conversation

Supported uploads should initially include bounded PDF, DOCX and plain-text files.

Only add image understanding or OCR after implementing appropriate file security, parsing limits and testing.

### Initial analysis

BriefBrain AI processes the supplied information and identifies:

- Business objectives
- Target audiences
- Project scope
- Deliverables
- Functional requirements
- Non-functional requirements
- Design preferences
- Technical constraints
- Content requirements
- Budget
- Deadlines
- Responsibilities
- Dependencies
- Explicit exclusions
- Acceptance criteria

Classify extracted information into:

- Confirmed
- Unclear
- Missing

Confirmed means explicitly stated or subsequently verified, not merely inferred by AI.

Unclear means ambiguous, incomplete or contradictory.

Missing means important information that has not been supplied.

Preserve the original request as an immutable source record.

Every AI-extracted confirmed or unclear requirement must have an exact supporting quotation from an identified source.

### Interactive discovery

Generate relevant clarification questions.

Allow the user to answer through text or voice.

After each completed answer:

1. Preserve the original response.
2. Analyse the answer in the full project context.
3. Identify new information.
4. Validate supporting quotations.
5. Detect contradictions.
6. Propose requirement updates.
7. Resolve answered questions.
8. Recalculate project readiness.
9. Select the next meaningful unanswered question.

Do not automatically accept uncertain interpretations.

Allow the user to skip, defer, correct or reject suggestions.

### Human review

Users must be able to:

- Review individual requirements
- View supporting evidence
- Accept or reject AI interpretations
- Edit requirements
- Clarify uncertain information
- Approve changes
- Confirm exclusions
- Review unresolved decisions

Client confirmation of intent and developer approval of feasibility must remain distinct.

### Final output

Generate two views from the same approved project data:

1. Client-friendly project brief.
2. Developer-oriented technical brief.

Include:

- Project overview
- Business goals
- Confirmed scope
- Confirmed features
- Deliverables
- Explicit exclusions
- Responsibilities
- Constraints
- Timeline
- Budget
- Dependencies
- Acceptance criteria
- Unresolved decisions
- Prioritized client questions

Never invent unresolved information.

Label it To be confirmed.

Allow users to edit, copy, print, download, export and securely share their brief.

## 7. BriefBrain AI — complete specification

Implement BriefBrain as a contextual requirement intelligence system rather than a generic chatbot.

### Project memory

Maintain project-specific memory containing:

- Original client sources
- Accepted client responses
- Extracted requirements
- Human verification decisions
- Current approved scope
- Developer-defined information needs
- Unresolved questions
- Historical brief versions
- Relevant conversation history

Preserve important context across sessions.

Use bounded context management and retrieval where justified.

Do not send unlimited conversation history to an AI provider.

### Adaptive questioning

Ask one meaningful question at a time during guided discovery.

Rank unresolved questions based on:

- Scope impact
- Development blockers
- Cost and schedule impact
- Dependencies
- Risk of misunderstanding

Use transparent, configurable ranking rules.

Never ask questions that have already been answered unless a genuine contradiction or clarification need exists.

### Domain-specific intelligence

Create curated discovery checklists for:

- Business websites
- E-commerce platforms
- SaaS products
- Mobile applications
- AI applications
- Educational platforms
- Healthcare applications
- Restaurant and hotel websites
- Dashboards
- Portfolio websites
- Enterprise software
- Custom projects

Treat these checklists as discovery guidance, not evidence of requested functionality.

Allow developers to define custom discovery templates and information requirements.

### Ambiguity detection

Detect phrases such as:

- Modern
- Professional
- Simple
- Quickly
- Affordable
- User-friendly
- Secure
- Scalable
- Similar to another application

Explain why clarification is required.

Ask relevant project-specific questions rather than generic definitions.

### Contradiction detection

Example:

Original client response:
"No online payments are required."

New response:
"Customers should pay online."

Detect the conflict.

Preserve both source statements.

Create a proposed change.

Ask the client to clarify the intended scope.

Never silently overwrite the approved requirement.

### Evidence validation

Implement deterministic evidence validation outside the AI model.

Every extracted confirmed or unclear requirement must include:

- Source identifier
- Exact supporting quotation
- Requirement description
- Verification status

Verify quotations against the identified source.

Reject fabricated quotes and unknown source identifiers.

Exact quote matching alone does not prove semantic correctness. Preserve human review for interpretation.

### AI provider architecture

Implement a modular AI provider abstraction.

Initially integrate Gemini using the owner's existing BriefReady Google Cloud project and API credentials.

Select an available supported model through current official documentation and actual API capability checks.

Do not hardcode outdated model identifiers.

Use structured responses with validated schemas.

Implement:

- Request timeouts
- Bounded retries
- Rate-limit handling
- Structured error responses
- Invalid-output recovery
- Usage monitoring
- Configurable cost controls
- Provider failure handling
- Privacy-aware context selection

Do not automatically retry permanent failures.

Do not simulate successful AI responses.

An explicitly labeled local rule-based mode may be provided as a limited fallback, but must never be represented as genuine model analysis.

## 8. BriefVoice AI — complete specification

Build a genuinely conversational voice engine inspired by the natural interaction style of ChatGPT Dot.

Do not limit BriefVoice to speech-to-text, a voice recorder or a chatbot reading text aloud.

### Core voice capabilities

- Real-time two-way spoken conversation
- Natural speech generation
- Streaming audio input and output
- Voice activity detection
- Context-aware responses
- Conversation interruption where supported
- Automatic or user-selected language handling
- Language switching
- Mixed-language understanding
- Live transcript
- Transcript correction
- Intelligent clarification questions
- Live proposed requirement updates
- Session pause and resume
- Graceful reconnection
- Text fallback
- User-controlled microphone access
- Final brief review and read-aloud

### Target languages

Initially target:

- English, including Indian English
- Hindi
- Telugu
- Tamil
- Hinglish
- Telugu-English mixed speech

Additional languages can be introduced after successful evaluation.

Do not advertise a language as supported until it has been tested.

### Conversation intelligence

BriefVoice must use the same BriefBrain project context and discovery logic.

The assistant should:

- Speak naturally and professionally.
- Ask short, relevant questions.
- Adapt to the user's technical knowledge.
- Avoid unnecessary repetition.
- Understand corrections.
- Handle uncertainty explicitly.
- Confirm important dates, numbers, budgets and exclusions.
- Allow users to stop or defer decisions.
- Avoid inventing project commitments.

The voice model must never directly overwrite approved requirements.

All proposed changes must pass the shared validation and review system.

### Example conversation

Client:
"I have a clothing business. I need a website where customers can see my products."

Assistant:
"Would you like customers to purchase directly through the website or contact you through WhatsApp?"

Client:
"WhatsApp is enough. I don't need online payments."

Assistant:
"Understood. Will you provide the product photos and prices, or should the developer prepare them?"

The engine should automatically propose updates to the project requirements and determine the next useful question.

### Voice technology

Evaluate current official documentation for:

- Gemini Live API
- Sarvam AI speech services
- Other suitable real-time voice providers if necessary

Choose a primary implementation based on:

- Natural interaction quality
- Indian-language accuracy
- Mixed-language handling
- Latency
- Interruption support
- API availability
- Cost
- Reliability
- Privacy terms

Do not integrate unnecessary providers.

Use provider-supported real-time transport, short-lived session credentials and secure server authorization.

Permanent API credentials must never appear in browser code.

If the chosen provider requires a persistent real-time server, deploy it on infrastructure that explicitly supports that architecture.

Do not assume a conventional serverless function can host an indefinitely persistent WebSocket connection.

### Voice interface

Create an original premium voice interface featuring:

- Responsive purple conversational sphere or waveform
- Genuine listening, thinking and speaking states
- Real audio activity visualisation
- Live conversation transcript
- Language selection
- Microphone controls
- Pause and resume
- Interruption handling
- End session
- Switch to text
- Live requirement preview

The visual state must reflect actual session activity.

Do not simulate microphone activity, AI responses or conversation progress.

### Voice privacy

Require explicit consent before capturing audio.

Explain which external services process the audio.

Allow users to stop the microphone immediately.

Do not retain raw audio by default.

Preserve transcripts only according to the user's selected retention and project settings.

Test microphone permission denial, network interruption, provider failure and unsupported browsers.

## 9. ScopeLock — complete specification

Develop a reliable requirement versioning and scope change management system.

Maintain:

- Original project source
- Initial brief
- Current accepted brief
- Historical versions
- Proposed changes
- Change author
- Change reason
- Supporting evidence
- Approval history

Track:

- Added requirements
- Modified requirements
- Removed requirements
- Explicit exclusions
- Confirmed decisions
- Rejected proposals

Provide:

- Version timeline
- Side-by-side comparison
- Requirement-level change highlighting
- Conflict detection
- Accept and reject controls
- Change comments
- Restoration through a new historical version
- Client approval
- Developer feasibility approval

Approved versions must remain immutable.

Restoring a previous version must create a new version rather than deleting history.

Use transactional database operations to avoid partially applied changes.

Bind approvals to the specific project version and requirement state.

Prevent unauthorized users from modifying or approving another user's project.

Display possible scope, cost and schedule implications without inventing estimates.

## 10. ReadyCheck — complete specification

Build a transparent readiness and completeness assessment.

Evaluate:

- Project objective
- Scope clarity
- Functional requirements
- Non-functional requirements
- Technical dependencies
- Content readiness
- Timeline
- Budget
- Responsibilities
- Acceptance criteria

Show:

- Overall completeness
- Category-level completeness
- Critical blockers
- Unresolved decisions
- Contradictions
- Suggested next actions
- Readiness stage

Readiness stages:

- Discovery in progress
- Ready for discussion
- Ready for estimation
- Ready for development

Use transparent rules and project-specific applicability.

Do not calculate a misleading score from irrelevant or optional information.

Critical unresolved blockers must override high completeness scores.

Readiness is not AI confidence.

Generate suggested acceptance criteria separately from client-confirmed criteria.

Require human approval before incorporating suggestions into accepted scope.

## 11. User accounts and collaboration

Implement a complete account system for registered users while preserving guest access to the core product.

Use a dedicated BriefReady Supabase project or another justified isolated authentication and database solution.

Never reuse Markloom's database or authentication project.

Support:

- Registration
- Email verification
- Sign in
- Sign out
- Password reset
- Session recovery
- Account settings
- Project ownership
- Project invitations
- Participant roles
- Account deletion
- Data export

Project roles may include:

- Owner
- Developer
- Client
- Reviewer
- Read-only participant

Enforce permissions on the backend and database.

Frontend route protection alone is insufficient.

Use secure invitations with expiry, revocation and authorized role assignment.

If invitation emails require an external email service, obtain approval before enabling paid resources.

Do not claim invitation delivery until it has actually been tested.

Allow guest users to transfer a local project into a registered account after explicit approval.

## 12. Database and persistent storage

Design a dedicated PostgreSQL database with version-controlled migrations.

Possible entities:

- Profiles
- Workspaces
- Workspace memberships
- Projects
- Project memberships
- Sources
- Source attachments
- Requirements
- Requirement proposals
- Requirement dependencies
- Clarification questions
- Client responses
- Conversation sessions
- Conversation messages
- Brief versions
- Scope changes
- Approvals
- Readiness assessments
- Invitations
- Consent records
- Audit events
- AI usage records
- User preferences

Use relational integrity, indexes, transactions and appropriate uniqueness constraints.

Implement database authorization with Row Level Security or equivalent verified controls.

Test cross-account and cross-workspace isolation.

Store original source records and accepted historical versions immutably.

Store uploaded documents in private object storage.

Use authorized, expiring access URLs where appropriate.

Implement bounded uploads, MIME validation, filename handling and safe extraction.

Use IndexedDB for guest projects and offline-compatible local drafts.

Define synchronization behaviour explicitly.

Never expose one user's private project to another user.

## 13. Full website structure

Build a coherent public website and professional application workspace.

### Public website

- Home
- How It Works
- Product Tour
- Features
- About
- Help
- Contact
- Privacy Policy
- Terms of Service
- Sign In
- Sign Up
- Custom error pages

Add pricing only if a real pricing model has been approved.

Do not invent testimonials, customer counts, company addresses or commercial claims.

### Application workspace

- Project Dashboard
- Create Project
- My Projects
- Client Workspace
- Developer Workspace
- BriefBrain Analysis
- Evidence Explorer
- Interactive Discovery
- BriefVoice Conversations
- Requirement Map
- Project Brief Editor
- Deliverables Checklist
- ScopeLock Version History
- ReadyCheck Assessment
- Project Participants
- Notifications where genuinely implemented
- Account Settings
- Privacy and Data Controls

Every displayed navigation item must lead to meaningful implemented functionality.

Hide unfinished features from production navigation.

## 14. UI/UX and cinematic design

Build a premium, original SaaS experience comparable in engineering and creative quality to Markloom.

Do not create a generic dashboard template.

### Creative direction

Core visual concept:

From ambiguity to clarity.

Represent scattered client messages, incomplete information and disconnected ideas gradually transforming into organised, verified project documents.

Develop original artwork, typography, motion and interaction design.

### Design identity

Use a coherent visual system based on:

- Ivory and warm white surfaces
- Charcoal and deep neutral backgrounds
- Burgundy for BriefBrain
- Purple for BriefVoice
- Terracotta for ScopeLock
- Muted gold for ReadyCheck

Create a centralised semantic design-token system.

Ensure accessible contrast and consistent spacing, typography, controls and interaction states.

### Public experience

The landing page should provide:

- Strong hero composition
- Original visual storytelling
- Purposeful cinematic transitions
- Interactive product explanation
- Feature showcases
- Clear value proposition
- Immediate access to the application

Evaluate Three.js, React Three Fiber, GSAP and similar tools only where they provide meaningful visual value.

Use lazy loading, bounded rendering resolution, reduced-motion support and static mobile alternatives.

Do not force users to watch animations before using the product.

### Application experience

The application workspace should be calm, productive and professional.

Provide:

- Split-screen source and analysis review
- Clear requirement status indicators
- Evidence highlighting
- Structured document editing
- Search and filtering
- Responsive navigation
- Useful empty states
- Loading states
- Error recovery
- Keyboard accessibility
- Mobile and tablet support

Visualisations must be based on actual project data.

Do not display fabricated analytics or fake interactive results.

## 15. Requirement intelligence map

Implement an interactive visual relationship map after establishing reliable structured project data.

Display actual relationships among:

- Business objectives
- Requirements
- Deliverables
- Source evidence
- Dependencies
- Open decisions
- Development blockers

Differentiate confirmed relationships from AI-suggested relationships.

Do not invent dependency connections.

Provide an accessible list or table alternative.

Use a scalable layout and reasonable rendering limits for large projects.

## 16. Technology architecture

Use a modular architecture designed for maintainability, reliability and realistic deployment.

Preferred initial technology choices:

Frontend:
- Next.js
- React
- TypeScript
- Tailwind CSS
- Accessible reusable component system

Visual experience:
- Motion or equivalent
- GSAP where justified
- Three.js and React Three Fiber where justified

Backend:
- Next.js server-side route handlers for ordinary application APIs
- Dedicated backend or real-time service if required by the chosen voice architecture

Database:
- Dedicated Supabase PostgreSQL

Authentication:
- Supabase Auth or an equivalent verified solution

Object storage:
- Private Supabase Storage or equivalent

AI:
- Gemini API
- Structured model output
- Modular provider abstraction

Voice:
- Gemini Live API or a validated alternative

Validation:
- Zod
- Deterministic evidence and state validation

Testing:
- Vitest
- Playwright
- Database integration tests
- API contract tests
- Accessibility testing
- Load testing

Version control and CI:
- Git
- GitHub
- GitHub Actions

Hosting:
- Vercel for the web application
- Railway or suitable persistent infrastructure where required
- Dedicated database and storage services

These are preferred architectural choices, not mandatory dependencies.

Verify current official documentation, compatibility and deployment constraints before implementation.

Avoid unnecessary microservices and infrastructure complexity.

Document all architectural deviations.

## 17. API engineering

Design typed, versioned API contracts.

Implement appropriate operations for:

- Authentication and sessions
- Project creation and management
- Source ingestion
- Requirement analysis
- Evidence verification
- Adaptive discovery
- Voice session authorization
- Transcript processing
- Requirement proposals
- Version management
- Scope changes
- Approvals
- Readiness assessment
- Brief export
- Secure sharing
- Project invitations
- User privacy controls

Implement:

- Authentication
- Authorization
- Input validation
- Structured error responses
- Request-size limits
- Timeouts
- Abuse prevention
- Idempotency where necessary
- Pagination
- Safe retry behaviour
- Appropriate caching
- Request tracing without sensitive content

Document request and response formats.

Do not expose administrative credentials to the browser.

## 18. AI and data security

Treat all client messages, documents, transcripts and reference materials as untrusted data.

Protect against:

- Prompt injection
- Cross-site scripting
- Unauthorized project access
- Broken access control
- SQL injection
- Cross-site request forgery where applicable
- Insecure file uploads
- Server-side request forgery
- API abuse
- Excessive resource consumption
- Credential leakage
- Sensitive information in logs

Implement:

- Server-side secret management
- Secure environment variables
- Appropriate security headers
- HTTPS production configuration
- Request validation
- Output sanitization
- Authorization checks
- Database access policies
- Rate limits and usage budgets
- Dependency vulnerability checks

Do not claim that prompt injection protection is perfect.

The model must not have unrestricted authority to execute instructions or mutate approved project data.

Never commit secrets.

Never print actual API keys.

Never place permanent credentials in NEXT_PUBLIC variables.

## 19. Privacy and responsible AI

Implement clear user controls for:

- External AI processing consent
- Microphone consent
- Project data retention
- Transcript retention
- Project deletion
- Account deletion
- Data export

Minimize personal information collection.

Provide clear disclosure of external service providers and what information is transmitted.

Do not send unnecessary private project data to AI services.

Make retention and deletion behaviour accurate and operational.

Do not claim deletion has completed if the application only recorded a request.

Maintain human control over final project requirements.

Prepare privacy notices and terms based on actual product behaviour.

Do not invent legal operator details.

Obtain owner review and appropriate legal review before claiming compliance or officially launching commercial services.

## 20. Testing strategy

Testing is a mandatory part of development, not an optional final task.

### Unit testing

Test:

- Data schemas
- Evidence validation
- Requirement classification
- Question ranking
- Contradiction handling
- Scope changes
- Readiness calculations
- Permission rules
- Export generation

### Integration testing

Test:

- Application APIs
- Database persistence
- Database migrations
- Authentication
- Authorization
- Project membership
- AI provider responses
- Voice session authorization
- Version transactions
- Data deletion
- Storage access

### End-to-end testing

Use Playwright or an equivalent browser testing framework.

Test genuine user journeys:

1. Guest opens the website.
2. Guest analyses a project request.
3. Confirmed, unclear and missing requirements appear.
4. User reviews exact evidence.
5. User edits the brief.
6. User answers clarification questions.
7. User reviews deliverables.
8. User copies or exports the brief.
9. Registered user signs up and verifies email.
10. User creates a persistent project.
11. Client participates in discovery.
12. User starts a voice conversation.
13. User corrects a transcript.
14. User proposes a scope change.
15. Authorized participant approves or rejects it.
16. User reviews project readiness.
17. User saves and restores project history.
18. User deletes project data.

### Live AI testing

Use real provider credentials securely when available.

Test:

- Vague requests
- Detailed requests
- Explicit exclusions
- Conditional requirements
- Contradictions
- Multilingual requests
- Missing information
- Fabricated quotation attempts
- Prompt injection attempts
- Long input
- Invalid provider responses
- Network failures
- Rate limits

Create a labeled evaluation dataset and record expected outputs.

Measure evidence validity, unsupported confirmed requirements, critical-gap recall and repeated-question behaviour.

### Live voice testing

Test actual conversations in each advertised language.

Evaluate:

- Recognition quality
- Response quality
- Language switching
- Interruption handling
- Conversational latency
- Numbers and dates
- Corrections
- Session recovery
- Network interruption
- Microphone denial
- Text fallback

### Security testing

Test:

- Unauthorized resource access
- Cross-account data isolation
- Permission escalation
- Expired invitations
- Secret leakage
- Unsafe uploads
- Prompt injection
- API abuse protection

### Performance testing

Measure:

- Initial page loading
- AI response latency
- Voice latency
- Database query performance
- Bundle size
- Mobile rendering performance
- Memory consumption
- Concurrent request behaviour

Define realistic performance budgets.

Use load testing only against authorized infrastructure and within approved limits.

### Accessibility testing

Test:

- Keyboard navigation
- Focus visibility
- Screen reader labels
- Colour contrast
- Reduced motion
- Zoom
- Responsive layouts
- Form errors

Do not describe automated accessibility checks alone as complete accessibility certification.

## 21. Debugging and quality assurance

When a test fails:

1. Reproduce the issue.
2. Identify the root cause.
3. Inspect related functionality.
4. Implement a targeted correction.
5. Add or update regression tests.
6. Rerun affected tests.
7. Record the outcome.

Do not suppress errors merely to make a build pass.

Do not remove failing tests without a documented technical reason.

Do not use fake API responses in production to hide integration problems.

Separate:

- Mocked automated tests
- Local deterministic tests
- Live service tests
- Production browser tests
- Load tests
- Manual user acceptance tests

Only report results that were actually observed.

## 22. Deployment and infrastructure

Prepare isolated development, staging and production environments where practical.

Implement:

- Reproducible builds
- Locked dependencies
- Secure environment configuration
- Database migrations
- Automated CI checks
- Deployment health checks
- HTTPS
- Appropriate security headers
- Production error handling
- Monitoring
- Usage and cost monitoring
- Database backups
- Recovery and rollback procedures

Deploy the frontend and backend to compatible infrastructure.

Use a separate persistent service if the real-time voice architecture requires one.

Verify the deployed application rather than assuming a successful deployment means the product works.

Run production smoke tests covering the actual core workflow, authentication, database operations and AI provider integration.

Do not reuse Markloom infrastructure.

Obtain owner approval before:

- Purchasing services
- Enabling paid billing
- Creating billable resources
- Registering domains
- Publishing the production website
- Performing destructive infrastructure changes

## 23. Monitoring and operational readiness

Implement appropriate application observability.

Monitor:

- Server availability
- API error rates
- AI provider failures
- Response latency
- Voice connection failures
- Database errors
- Usage limits
- Unexpected resource consumption

Use privacy-preserving logs.

Do not store full private client requests or raw audio in ordinary operational logs.

Prepare:

- Incident response procedures
- Backup and restoration instructions
- Rollback instructions
- Credential rotation instructions
- Service outage procedures
- Support process
- Known limitations

Distinguish implementation completion from production operational readiness.

Do not claim unrestricted scalability, perfect uptime or complete security.

## 24. Documentation requirements

Maintain accurate, consolidated documentation, comparable to the engineering discipline of Markloom.

Create and maintain:

- README.md
- AGENTS.md
- BUILD_SPEC.md
- ARCHITECTURE.md
- API_CONTRACT.md
- DATABASE_SCHEMA.md
- DESIGN_SYSTEM.md
- PLAN.md
- PROGRESS.md
- TEST_RESULTS.md
- SECURITY.md
- PRIVACY_DATA_MAP.md
- DEPLOYMENT.md
- OPERATIONS.md
- LIMITATIONS.md
- AI_ASSISTANCE.md
- CHANGELOG.md

AGENTS.md must contain persistent instructions for future Codex sessions.

Preserve the product vision, architectural rules, testing standards, privacy requirements and development priorities.

Update documentation as functionality changes.

Do not produce redundant or misleading progress reports.

## 25. Autonomous engineering behaviour

Operate like an accountable engineering team.

Execute routine development tasks independently.

You are authorized to:

- Inspect the workspace
- Create project files
- Install necessary dependencies
- Write implementation code
- Start local development servers
- Create tests
- Run tests
- Inspect logs
- Debug errors
- Refactor code when necessary
- Create local commits
- Update documentation

Do not ask the owner to manually perform ordinary terminal commands when you can execute them yourself.

Request permission only for sensitive or consequential actions, including:

- Accessing secret credentials
- Paid services
- Billable infrastructure
- Public deployment
- Destructive operations
- Major product scope changes
- External sharing of private data
- Changes to unrelated repositories or systems

If an external service requires owner authentication, open or identify the appropriate secure configuration interface where possible.

The owner should enter secrets directly into approved environment files or secret-management interfaces.

Never ask the owner to paste API credentials into an ordinary chat message.

Use sub-agents only if the development environment actually supports them.

Do not pretend that unavailable tools or agents have been used.

## 26. Development milestones

Execute the project in the following order.

### Milestone 1 — Architecture and foundation

- Inspect the clean workspace.
- Review Markloom's engineering methodology.
- Establish the product requirements.
- Select the architecture.
- Define database schemas.
- Define API contracts.
- Establish design tokens.
- Configure development tools.
- Configure tests and CI.
- Establish secure environment configuration.
- Create the application foundation.

### Milestone 2 — Frontend and user experience

- Design the visual identity.
- Build the public website.
- Build responsive application layouts.
- Build guest and registered user flows.
- Create the project workspace.
- Implement accessible reusable components.
- Prepare genuine loading and error states.

During frontend development, clearly label temporary fixtures used for testing. Do not ship them as live product functionality.

### Milestone 3 — Backend, database and authentication

- Create version-controlled migrations.
- Implement secure authentication.
- Implement persistent projects.
- Implement permissions.
- Implement source storage.
- Implement application APIs.
- Test database isolation.
- Connect frontend and backend.

### Milestone 4 — BriefBrain AI

- Integrate genuine Gemini processing.
- Implement structured output.
- Implement evidence validation.
- Implement requirement analysis.
- Implement project memory.
- Implement adaptive questioning.
- Implement contradiction handling.
- Implement editable brief generation.
- Run live AI evaluation.

### Milestone 5 — BriefVoice AI

- Establish real-time voice architecture.
- Integrate the selected voice provider.
- Implement secure voice sessions.
- Implement natural conversation.
- Implement multilingual understanding.
- Implement transcript review.
- Connect voice to BriefBrain.
- Test actual audio conversations.

### Milestone 6 — ScopeLock

- Implement immutable historical versions.
- Implement change proposals.
- Implement requirement-level comparisons.
- Implement conflict handling.
- Implement client and developer approvals.
- Test transactional consistency.

### Milestone 7 — ReadyCheck

- Implement project-specific readiness rules.
- Implement blocker detection.
- Implement completeness calculations.
- Implement acceptance criteria review.
- Connect readiness to the actual approved project state.

### Milestone 8 — Complete product integration

- Connect all four engines.
- Implement exports.
- Implement secure sharing.
- Implement project history.
- Implement collaboration.
- Implement account and privacy controls.
- Implement the requirement intelligence map.
- Complete meaningful supporting pages.

### Milestone 9 — Security, testing and debugging

- Run complete automated tests.
- Run live API tests.
- Run live voice tests.
- Run database authorization tests.
- Run browser tests.
- Run accessibility tests.
- Fix identified defects.
- Add regression tests.
- Document remaining limitations.

### Milestone 10 — Performance and production preparation

- Optimize frontend loading.
- Optimize database queries.
- Optimize AI request behaviour.
- Optimize voice performance.
- Configure production security.
- Configure monitoring.
- Verify backup and rollback procedures.
- Complete launch documentation.

### Milestone 11 — Deployment

- Prepare GitHub source repository.
- Configure continuous integration.
- Prepare staging.
- Configure environment secrets.
- Deploy approved services.
- Apply database migrations safely.
- Verify production health.
- Test the public application.

### Milestone 12 — Public launch verification

- Complete real guest and registered user journeys.
- Verify live AI and voice functionality.
- Verify email delivery.
- Verify privacy controls.
- Verify project isolation.
- Verify data deletion and recovery.
- Verify performance and error handling.
- Review legal notices.
- Obtain owner launch approval.
- Record genuine launch readiness status.

## 27. Quality gates

Do not advance automatically past a milestone if critical acceptance criteria have failed.

At each milestone:

1. Inspect existing work.
2. Define the implementation scope.
3. Define acceptance criteria.
4. Implement the functionality.
5. Execute relevant tests.
6. Fix discovered defects.
7. Review security and privacy.
8. Update documentation.
9. Create a genuine milestone commit.
10. Report completed work and remaining blockers.

Avoid unnecessarily rebuilding working modules.

A successful build alone is not sufficient evidence of completion.

## 28. Progress report format

After each milestone, report:

- Milestone name
- Features implemented
- Features genuinely working
- Files created or modified
- Architectural decisions
- Actual test commands
- Actual test results
- Live service verification status
- Security checks
- Known issues
- External blockers
- Required owner approvals
- Relevant screenshots
- Local application URL
- Git commit reference
- Recommended next milestone

Never fabricate progress, screenshots, test results, deployment links or commit history.

## 29. Production definition of done

The platform is considered ready for an initial public launch only when:

- The website is publicly accessible over HTTPS.
- Guest users can complete genuine project analysis.
- Registered users can securely manage persistent projects.
- Authentication and account recovery work.
- BriefBrain performs real AI analysis.
- Confirmed requirements have verifiable evidence.
- Users can edit and export their project briefs.
- BriefVoice performs genuine voice conversations in the advertised supported languages.
- ScopeLock preserves versions and correctly handles approved changes.
- ReadyCheck evaluates actual project data.
- Project permissions and database isolation are verified.
- All visible production features perform their advertised functions.
- Critical security and reliability tests pass.
- Production user journeys are independently verified.
- Privacy controls operate as described.
- Monitoring and recovery procedures exist.
- Remaining limitations are documented.
- The owner has approved public launch.

Do not claim the product is universally production-ready simply because these initial launch checks pass.

## 30. Immediate execution instruction

Begin with Milestone 1 only.

Inspect the current workspace and the designated BriefReady repository.

Study the Markloom reference repository in read-only mode.

Create the complete product development foundation from scratch.

Before implementation, establish the necessary architecture and acceptance criteria.

Then execute the implementation yourself.

Do not merely return a theoretical plan.

Do not generate fake UI or simulated backend functionality.

Do not use temporary production shortcuts.

Save this development specification in BUILD_SPEC.md and establish persistent engineering instructions in AGENTS.md.

Create the initial architecture, database design, API contracts, design system, application foundation and testing configuration.

Run relevant checks.

Report actual results, implementation decisions, remaining risks and required owner approvals.

Stop at the Milestone 1 boundary so the owner can review the foundation before proceeding to frontend development.

BEGIN DEVELOPMENT NOW.