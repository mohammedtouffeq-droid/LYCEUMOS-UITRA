# LYCEUM - INTERNATIONAL PROJECT
## Global Product & Engineering Master Plan

**Release planning edition:** September 4, 2026  
**Current build:** A-to-Z foundation ZIP + Social Layer upgrade

> **Core promise:** Lyceum is a global learning platform, not a social-media clone. The product should feel premium, focused, safe, multilingual and useful on a normal phone as well as a powerful computer.

## 1. What this plan is solving

The current ZIP already contains a substantial platform foundation: authentication, profiles, curriculum, AI tutor hooks, learning graph, study rooms, globalization settings, privacy/compliance foundations, analytics, offline-first pieces, and a FastAPI + Next.js application structure.

The next task is not to throw that work away. The strategy is to turn the foundation into one coherent international product by connecting missing user flows, strengthening security, improving the experience, and adding the most technically difficult capabilities in a controlled order.

The first delivered social upgrade is:

- Username discovery using the existing stable username/user ID.
- Follow requests instead of unrestricted direct follows.
- In-app notifications for requests, acceptance and messages.
- Messaging is blocked server-side unless both users follow each other.
- Accepting a follow request creates a mutual connection, so the user can message immediately.
- A dedicated People & Messages area joins discovery, requests, notifications and focused messaging.

## 2. Product rules - non-negotiable

### Learning first
No reels, stories, infinite entertainment feed, or engagement mechanics designed to maximize scrolling. Social features exist to help learning, collaboration and study accountability.

### Safety by architecture
A UI button is never the security boundary. Permission checks must happen on the backend for follows, messages, groups, files, calls and AI data.

### Global from the foundation
Use stable IDs, UTC timestamps, locale-aware rendering, translation-ready copy, time-zone-aware schedules, curriculum abstraction, country/region data residency fields, and low-bandwidth fallbacks.

### Offline should degrade gracefully
Reading and basic study workflows should keep working when a connection is weak. Sync should reconcile changes when the connection returns.

### Free to launch, not falsely “free forever”
The project should use open-source software and free service tiers as long as the traffic fits inside those limits. No architecture can honestly promise unlimited worldwide scale at zero operating cost. The target is a zero-cost launch envelope with a clear upgrade path.

## 3. International product surface

### A. Identity and account
- Username and public handle.
- Display name, avatar, bio, education and institution.
- Profile visibility controls.
- Login, logout, password recovery, optional 2FA.
- Session history and security events.
- Country, language, time zone and academic calendar settings.
- Privacy export and account deletion flow.

### B. People and relationships
- Search by username/name.
- Follow request.
- Accept/decline request.
- Mutual connection state.
- Block and mute.
- Report and moderation workflow.
- Notification center.
- Direct messaging only after mutual follow.

### C. Communication
- 1-to-1 focused study messages.
- Study groups.
- Group roles: owner, teacher/moderator, member.
- Message moderation, rate limits and abuse controls.
- Attachment pipeline for notes/resources with file-type and size controls.
- Later: voice/video classroom layer.

### D. Learning
- Curriculum packs by country/board/institution.
- Notes, practice, quizzes and revision.
- Learning graph and mastery signals.
- Personalized path and recommendations.
- Study rooms.
- Projects, portfolios and credentials.
- Teacher classroom tools.
- Parent/minor safety boundaries.

### E. AI Tutor - the company-level differentiator
The AI Tutor should feel like a consistent member of the Lyceum product rather than a generic chat box.

Target capabilities:
- Ask a question in the user's own language.
- Explain at beginner, intermediate and advanced levels.
- Adapt tone, pace and examples.
- Generate notes, summaries, quizzes, flashcards, revision plans and study tasks.
- Read structured learning data when permitted.
- Work with text and, later, image inputs.
- Produce downloadable study artifacts such as notes and PDFs.
- Generate code examples and run safe educational code in an isolated sandbox.
- Keep the learner in control of what is stored and shared.

## 4. Zero-cost AI strategy

Do not make the whole product dependent on a commercial AI API key.

Use a tiered model architecture:

**Tier 0 - deterministic study engine**
Rules, curriculum data, retrieval, templates, calculators, quiz generators, flashcard logic, revision logic and safety policies. This handles many requests with no external inference cost.

**Tier 1 - browser-local AI**
Use WebAssembly/WebGPU-compatible models in the browser for lightweight tasks such as classification, embeddings, short summarization, translation helpers and selected vision tasks. Browser inference avoids sending every request to a paid model service. Hugging Face documents browser execution through Transformers.js, including WebGPU and quantized models. This is strongest on capable devices and must have a CPU/WASM fallback. [1]

**Tier 2 - optional provider adapters**
The existing `ai_provider` boundary should remain provider-neutral. A user or deployment can connect a hosted model later without redesigning the product.

**Tier 3 - owned inference**
Only after the platform proves product-market fit should a dedicated inference service be introduced. The model layer stays behind one internal interface so the rest of Lyceum does not care which model runs behind it.

## 5. AI “personality” architecture

The tutor should not simply be assigned a prompt and called complete. Build an explicit Tutor Operating Layer:

1. Identity - stable Lyceum tutor persona and communication principles.
2. Learner context - level, language, subjects, goals and weak concepts.
3. Teaching mode - explain, hint, practice, evaluate, revise, create, code, research.
4. Memory policy - short-lived conversation context plus user-controlled long-term learning memory.
5. Citation policy - distinguish known curriculum content from generated explanations.
6. Safety layer - block disallowed content and protect minors.
7. Tool layer - notes, graph, quiz generation, file creation, sandbox and search adapters.
8. Quality layer - confidence signals, test suites, regression prompts and human review paths.

## 6. Camera / image questions

A camera question should be a separate multimodal pipeline rather than a front-end upload directly into the tutor.

Flow:

Camera -> client-side compression -> permission/consent check -> secure upload -> image validation -> vision model -> OCR/visual understanding -> Tutor context -> answer -> optional saved note.

The no-API-key path should prioritize local/browser inference where feasible and provide a clear fallback when a device cannot run the required model. Some larger multimodal models will require server-side inference; that is not honestly zero-cost at global scale.

## 7. Video calling and Zoom-style classes

This stays late in the roadmap because real-time communication is infrastructure-heavy.

Required architecture:
- WebRTC media transport.
- Signaling service.
- STUN/TURN strategy.
- Classroom/session identity.
- Host/co-host permissions.
- Mute/camera/hand-raise controls.
- Screen sharing.
- Chat and shared resources.
- Reconnection handling.
- Recording only after explicit policy and consent design.
- Moderation and classroom safety controls.

A free prototype can be built, but a smooth worldwide classroom product cannot be guaranteed at unlimited scale without paid relay/compute capacity. The design should therefore support a free prototype mode plus a later production media layer.

## 8. Groups and study communities

Build groups on top of the same relationship and permission foundation:

- Create private/public study groups.
- Invite mutual connections.
- Group membership roles.
- Topic and curriculum tags.
- Pinned notes/resources.
- Group announcements.
- Group chat.
- Teacher-led classroom mode.
- Report, block and moderation actions.
- Optional approval for new members.

The current study-room tables should remain the foundation instead of creating an unrelated second chat system.

## 9. Home page - redesign target

The home page should become a command center, not a list of cards.

Primary zone:
- Premium space/celestial visual system.
- One clear “what should I do next?” answer.
- Current learning streak and mastery.
- Resume learning.
- AI Tutor entry point.
- Notifications/requests signal.
- Active study group signal.

Secondary zone:
- Weak concepts.
- Revision due.
- Upcoming assessment.
- Current goal.
- Recent saved resources.

The visual system should stay dark, cinematic and realistic, but information density must remain readable on mobile.

## 10. Settings / Control Center

Separate settings into clear domains so the platform does not become a giant mixed form:

**Account** - username, email, password, sessions.  
**Profile** - display name, bio, avatar, visibility.  
**Social** - requests, connections, blocks, mutes, messaging permissions.  
**Learning** - level, daily minutes, subjects, curriculum.  
**AI** - tutor persona, language, voice preferences, memory.  
**Notifications** - social, learning, assessment, security.  
**Privacy** - data export, activity visibility, consent.  
**Accessibility** - text size, contrast, reduced motion, screen reader.  
**Global** - country, region, language, time zone, academic calendar.  
**Security** - 2FA, sessions, login history, recovery.

## 11. International architecture

### Frontend
Keep Next.js as the web application shell. Use responsive/PWA behavior and progressively enhance device capabilities.

### API
Keep FastAPI as the feature/service boundary while the current project is still manageable. Routers should remain thin; business rules should live in services/database helpers.

### Database
Current SQLAlchemy metadata supports SQLite for local development and PostgreSQL in production. Keep stable internal IDs, strong indexes, foreign keys, and idempotent migrations.

### Realtime
Use a dedicated realtime boundary for messaging, presence, group events and later WebRTC signaling. Do not put long-lived socket state inside request-only database handlers.

### Files
Move user-generated files to object storage when the project reaches that stage. The application should store metadata and signed references, not huge blobs in relational rows.

### Edge/performance
Cache static assets aggressively. Keep API responses small. Paginate social/search/message data. Avoid unbounded joins and full-table searches.

### Observability
Track latency, errors, rate limits, AI failures, notification delivery, message send failures, sync failures and media session quality without storing unnecessary personal content.

## 12. Suggested build sequence

**Phase 1 - identity/social completion (current)**
Username discovery -> follow request -> notification -> mutual-follow DM -> block/mute/report -> social UI.

**Phase 2 - messaging maturity**
Conversation list -> unread state -> read receipts -> pagination -> safe attachment metadata -> message moderation -> realtime delivery.

**Phase 3 - groups**
Study groups -> group permissions -> group chat -> announcements -> classroom resources.

**Phase 4 - home and navigation redesign**
Premium home -> notification/request center -> people entry point -> clean settings information architecture.

**Phase 5 - AI Tutor core**
Tutor operating layer -> memory policy -> browser/local inference path -> retrieval from Lyceum learning data -> artifact generation -> evaluation suite.

**Phase 6 - multimodal tutor**
Camera -> image validation -> OCR/vision -> multimodal tutoring -> save as note/PDF.

**Phase 7 - learning intelligence**
Knowledge graph -> mastery estimation -> adaptive paths -> spaced revision -> recommendations.

**Phase 8 - creator/teacher ecosystem**
Course authoring -> groups -> projects -> portfolio -> credentials -> moderation.

**Phase 9 - live classroom**
WebRTC -> signaling -> TURN -> class permissions -> screen share -> classroom safety.

**Phase 10 - global scale**
Regional deployment -> cache/edge tuning -> read replicas where needed -> data residency strategy -> queueing -> advanced observability.

## 13. Worldwide performance plan

“International” should mean the product remains usable from a slower phone and slower connection, not merely that the site is translated.

Build these into every feature:

- Fast first render.
- Small JS bundles.
- Image resizing and compression.
- Lazy loading.
- Offline lesson cache.
- Queue writes while offline.
- Paginated lists.
- Debounced search.
- Server-side authorization.
- CDN-cached static assets.
- Regional API routing when scale justifies it.
- Time-zone-safe scheduling.
- Locale-safe dates/numbers/currency.
- Reduced-motion option.
- Keyboard and screen-reader support.

## 14. Current zero-cost infrastructure envelope

For early public prototypes, Cloudflare's free offerings can cover useful pieces of an international edge stack. Current documentation lists a Workers Free limit of 100,000 requests/day and Cloudflare documents static Pages asset requests as free/unlimited; D1 Free includes daily read/write allowances and 5 GB of total storage; R2 currently lists 10 GB-month of Standard storage plus request allowances with free internet egress. These are service limits, not a promise of unlimited production scale. [2][3][4]

GitHub Actions remains free for standard runners in public repositories, and GitHub Free currently lists included Actions storage/minutes for private repositories. This makes a public-repository CI path attractive for the open development workflow. [5]

**Recommended zero-cost launch topology:**

Browser/PWA -> Cloudflare edge/static delivery -> existing API -> SQLite for local development / PostgreSQL for production -> object storage when needed.

The architecture must be able to replace the free-tier component before it becomes a bottleneck.

## 15. Security model

Every feature should pass these gates:

Authentication -> authorization -> input validation -> rate limiting -> abuse handling -> audit event -> safe response.

Social-specific rules:
- Search only public profiles.
- Follow request creation checks target existence and self-follow.
- Accept/decline verifies request ownership.
- Mutual-follow state is recomputed server-side.
- DM endpoint rejects non-mutual users.
- Block/mute state must override communication.
- Message bodies have strict size limits and output escaping.
- Notifications are user-scoped.

## 16. Data / privacy design

Keep the existing privacy/export/deletion foundation and extend it to social data.

A user export should eventually include:
- profile
- social connections and requests
- notification records
- direct-message metadata/content according to product policy
- learning history
- saved artifacts
- consent records
- security events where appropriate

Deletion should cascade or anonymize dependent data according to the retention policy. Do not keep hidden copies merely because they are technically convenient.

## 17. International curriculum strategy

Do not hard-code one school system into the product.

Curriculum object model:
Country -> education system -> level -> board/institution -> subject -> chapter -> topic -> learning objective -> assessment style.

Examples already present in the current seed include CBSE, ICSE, GCSE, A-Level, International Baccalaureate and Advanced Placement. The same model should support more systems without changing the learning engine.

## 18. Quality gates before calling a feature “done”

A feature is complete only when all are true:

1. UI works on desktop and mobile.
2. Backend permission checks exist.
3. Validation and rate limits exist.
4. Unit/integration tests exist.
5. Migration exists for production schema changes.
6. Error states are visible and understandable.
7. Offline/slow-network behavior has a defined fallback.
8. Accessibility has been checked.
9. Logs/metrics do not leak unnecessary private data.
10. Documentation and recovery steps are updated.

## 19. Definition of the International Lyceum

The finished product should feel like one connected system:

**Identity** tells Lyceum who the learner is.  
**Learning graph** tells it what the learner knows.  
**AI Tutor** teaches the next concept.  
**Practice** tests it.  
**Revision** repairs weak areas.  
**People** connect learners with trusted study partners.  
**Groups** create focused communities.  
**Classrooms** enable live teaching.  
**Portfolio/credentials** carry learning beyond the platform.

The goal is not to make the biggest feature list. The goal is to make these systems reinforce each other without turning Lyceum into a distraction platform.

## 20. Immediate build target after this release

The next engineering block should be:

**Social completion -> conversation list/unread state -> group chat -> notification center -> home redesign -> AI Tutor operating layer.**

The hardest item, AI Tutor, should be developed as a real subsystem with model adapters, local inference paths, retrieval/tools, memory controls, evaluation and safety - not as one giant prompt.

## Sources used for current infrastructure notes

[1] Hugging Face Transformers.js, WebGPU and browser inference documentation: https://huggingface.co/docs/transformers.js/  
[2] Cloudflare Workers pricing and Free plan limits: https://developers.cloudflare.com/workers/platform/pricing/ and https://developers.cloudflare.com/workers/platform/limits/  
[3] Cloudflare D1 pricing/free limits: https://developers.cloudflare.com/d1/platform/pricing/  
[4] Cloudflare R2 pricing/free tier: https://developers.cloudflare.com/r2/pricing/  
[5] GitHub Actions billing/usage: https://docs.github.com/en/actions/concepts/billing-and-usage and https://docs.github.com/en/billing/reference/product-usage-included
