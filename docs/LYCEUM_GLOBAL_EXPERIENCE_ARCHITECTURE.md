# LYCEUM — UNIVERSAL LEARNING OS
## Global Experience + Cosmic Design Architecture (Phase 1 / Task 1.5)

---

### Executive Summary

Lyceum is not a toy LMS, student prototype, or generic AI dashboard. It is a production-grade, global **Universal Learning Operating System** spanning Web and Mobile.

The mission of **Phase 1 / Task 1.5** is to establish the overarching **Product Experience Architecture**, **Canonical Cosmic Visual Language**, **Real Space Media Architecture**, **Global Product Information Architecture**, and **Reusable Experience Primitives**.

This builds directly on the completed and accepted foundations:
- **Phase 1 / Task 1.1**: Design Tokens & Theme Foundation (`tokens.css`, `theme.css`, `ThemeContext`, `useTheme`)
- **Phase 1 / Task 1.2**: Accessibility Foundation (`VisuallyHidden`, `LiveRegion`, `FocusTrap`, `usePrefersReducedMotion`)
- **Phase 1 / Task 1.3**: Unified Application Shell (`AppShell`, `AppSidebar`, `MainContent`, `MobileAppShell`)
- **Phase 1 / Task 1.4**: Settings & Control Center (`SettingsRegistry`, `SettingsLayout`, `useSettings`)

---

### 1. Lyceum Visual Philosophy & Cosmic Design Language

#### Core Brand Identity
$$\text{UNIVERSE} + \text{LEARNING} + \text{EXPLORATION} + \text{INTELLIGENCE}$$

The product feels:
- **Cinematic & Majestic**: Deep astronomical horizons and celestial staging that inspire awe and curiosity.
- **Intelligent & Calm**: Subdued, low-noise dark surfaces, controlled typography, and disciplined contrast; not a chaotic gaming dashboard.
- **Trustworthy & Human**: Purposeful layout and clear readability, ensuring accessibility for learners of all ages worldwide.
- **Technically Sophisticated**: Precise geometric proportions, clear orbital metaphors, and performant interactions.

#### Cosmic Metaphors with Direct Product Meaning

Rather than applying decorative planets and stars randomly, every cosmic element maps directly to an educational concept:

| Product Concept | Cosmic Metaphor | UX Purpose & Meaning |
| :--- | :--- | :--- |
| **Home Overview** | Universe / Galaxy | Comprehensive overview of the learner's entire educational universe, streak, and daily orbit. |
| **Learning Journey** | Orbital Path | Continuous, compound trajectory connecting foundational lessons to advanced mastery. |
| **Subjects / Fields** | Stellar Systems | Cohesive clusters of knowledge (e.g. Mathematics, Astrophysics, Computer Science). |
| **Courses / Syllabi** | Missions | Goal-oriented exploratory missions with clear milestones, prerequisites, and completion proofs. |
| **Lessons & Units** | Checkpoints | Individual steps and concepts along an orbital path. |
| **Projects & Labs** | Expeditions | Hands-on, practical deep-dives producing real artifacts and evidence of skill. |
| **Mastery / Retention** | Gravitational Stabilization | Stronger memory retention represents stable planetary orbits that resist forgetting curves. |
| **AI Tutor** | Intelligent Companion | Guiding celestial intelligence (Socratic dialogue, voice teacher, real-time reasoning). |
| **Study Groups** | Constellations | Collaborative peer networks linked together for joint study and focus rooms. |
| **Control Center** | Mission Control | System-wide preferences, themes, telemetry, security, and assistive technologies. |

#### Visual Anti-Patterns (Explicitly Prohibited)
- **NO** random neon glows or intense radioactive borders.
- **NO** noisy, distracting animated starfields that harm readability.
- **NO** gaming or arcade HUD styling.
- **NO** arbitrary decorative 3D planets obscuring course text.
- **NO** generic purple/blue gradients pasted across arbitrary cards.
- **NO** copied NASA branding; use NASA/ESA media with proper scientific attribution as raw educational imagery.

---

### 2. Global Product Information Architecture

The global information architecture defines 11 canonical product domains across Web and Mobile:

```
Lyceum Product Architecture
│
├── 1. Home Universe          (/)                      - Galaxy overview, streak, daily priorities, celestial stage
├── 2. Learn                  (/learn)                 - Universal pathways (school, college, career, lifelong)
├── 3. Curriculum             (/curriculum)            - Missions, courses, syllabus tree, prerequisite graph
├── 4. Practice & Mastery     (/practice)              - Orbital drills, spaced repetition, diagnostic questions
├── 5. Explore & Labs         (/search, /vision)       - Universal semantic search, vision lab, experimental tools
├── 6. Projects & Build       (/completion, /labs)     - Practical expeditions, code sandbox, portfolio evidence
├── 7. Progress & Analytics   (/learning-graph)        - Stellar cartography, compound mastery, memory moments
├── 8. AI Brain & Tutor       (/tutor, /ai-brain)      - Socratic companion, multi-accent voice tutor, multimodal
├── 9. Community & Rooms      (/study-rooms, /social)  - Constellation study rooms, peer pomodoro, academic groups
├── 10. Identity & Trust      (/account)               - Verified learner credentials, institutional trust badges
└── 11. Control Center        (/settings)              - Global preferences, themes, accessibility, security
```

The typed domain model is established in:
- Web: [`apps/web/lib/navigation/productAreas.ts`](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/lib/navigation/productAreas.ts)
- Mobile: [`apps/mobile/src/navigation/productAreas.ts`](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/mobile/src/navigation/productAreas.ts)

---

### 3. Experience Modes

Lyceum uses 4 distinct shell experience modes built on Task 1.3 `ShellContext`:

1. **`default` (Normal Product Experience)**:
   - Full navigation sidebar, header controls, content container `default` or `wide`.
   - Used for: Dashboard, Learn, Settings, Community, Progress.
2. **`minimal` (Focused Administrative / Public)**:
   - Sidebar collapsed or hidden, minimal header, centered content container.
   - Used for: Login, Registration, Single-item Verification, Print Views.
3. **`focused` (Deep Learning & Reading Mode)**:
   - Distraction-free reading width (720px), maximized line-height typography, auto-collapsing sidebar.
   - Used for: Curriculum reading, Long-form study, Practice question execution.
4. **`immersive` (Interactive Cosmic & Voice Experiences)**:
   - Full viewport canvas, celestial background, floating controls, overlay chat.
   - Used for: Live AI Voice Teacher, Video Calling, Interactive Computer Vision Canvas.

---

### 4. Real Space Media Strategy & Public Domain Licensing

Lyceum utilizes authentic imagery and video footage from astronomical observatories and space agencies.

#### Public Domain & Attribution Compliance
- **NASA / US Federal Works**: Under 17 U.S. Code § 105, works created by NASA or U.S. government agencies are generally in the public domain and free to reproduce and distribute for educational use.
- **ESA / Hubble / Webb**: European Space Agency Hubble and Webb images are licensed for educational and public communication with proper credit.
- **Attribution Contract**: Every space media item in [`apps/web/lib/media/registry.ts`](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/lib/media/registry.ts) maintains a typed `MediaCredit` declaring:
  - `organization` (e.g. NASA / ESA / STScI)
  - `missionOrTelescope` (e.g. Apollo 8, Hubble, James Webb Space Telescope, Chandra)
  - `photographerOrPI` (e.g. Bill Anders, Hubble Heritage Team)
  - `sourceIdentifier` (e.g. AS08-14-2383, PIA18033)
  - `licenseUrl`

#### Performance & Bandwidth Guardrails
- **Lazy Loading**: Space media is loaded on-demand using modern formats (`.webp`, streaming `.mp4`).
- **CSS Fallback Gradients**: Every asset declares a mathematical `fallbackGradient` that mirrors its color palette, ensuring instant layout stabilization with zero network latency.
- **Low-Bandwidth Mode Support**: When `navigator.connection.saveData` or low-bandwidth mode is active, video playback is bypassed in favor of lightweight poster images.
- **Reduced-Motion Integration**: Respects OS `prefers-reduced-motion` via `usePrefersReducedMotion()`; video automatically pauses, displaying static imagery.
- **Audio Autoplay Prohibited**: Video hero elements are strictly `muted` and `playsInline`.

---

### 5. Core Experience Primitives Architecture

Standardized UX composition primitives are established under [`apps/web/lib/experience/`](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/lib/experience/):

1. **`CosmicBackdrop`**: Reusable atmospheric background rendering star layers, orbital lighting, and theme adaptation.
2. **`ReadabilityOverlay`**: Contrast protection scrim ensuring foreground text meets WCAG AAA standards.
3. **`PageIntro`**: Standardized top-of-page header with eyebrow, title (`h1`), description, and primary action slot.
4. **`SectionHeader`**: Section divider with eyebrow, title (`h2`), and secondary actions.
5. **`MetricCard`**: Standardized metric primitive with numeric values, unit labels, contextual notes, and trend arrows.
6. **`LearningCard`**: Base learning container with media slot, eyebrow, title, description, and progress indicator.
7. **`MissionCard`**: Course/mission specialized card with difficulty rating (`foundation`, `intermediate`, `advanced`, `mastery`), unit count, duration, and prerequisite status.
8. **`JourneyCard`**: Orbital path card showing milestone completion ratios and next checkpoint resume buttons.
9. **`StatusBadge`**: Semantic badge with tokenized intents (`neutral`, `accent`, `success`, `warning`, `danger`, `future`, `ai`).
10. **`ResponsiveGrid`**: Grid layout primitive supporting `cols={1|2|3|4|'auto'|'wide-first'}` with standard breakpoint wrapping.
11. **`ContentRail`**: Accessible horizontal scrolling carousel with keyboard and button scroll controls.

---

### 6. States as First-Class Design Requirements

States are treated as design requirements, not afterthought exceptions. Implemented in [`ExperienceStates.tsx`](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/lib/experience/ExperienceStates.tsx):

- **`LoadingState`**: Smooth orbital spinner accompanied by polite `role="status"` live region announcements.
- **`EmptyState`**: Dashed border container with contextual glyph, clear explanatory copy, and affirmative call to action.
- **`ErrorState`**: Alert container (`role="alert"`) with error message and action retry callback.
- **`OfflineState`**: Offline notification badge showing cached unit availability and automatic background sync readiness.
- **`LockedState`**: Clear badge indicating required prerequisite courses and mastery thresholds.
- **`FutureState`**: Explicit communication of future roadmap capabilities without fake interactive illusions.
- **`AIThinkingState`**: Subtle pulsing orbital node announcing real-time Socratic synthesis.
- **`AIStreamingState`**: Live generation indicator showing ongoing cognitive token streaming.
- **`AIErrorState`**: Graceful fallback banner allowing manual learning continuation when external AI engines are offline.
- **`ContentUnavailableState`**: Polite notification for region-restricted or tier-specific materials.

---

### 7. Web & Mobile Parity Strategy

Web and Mobile share identical product language, semantic models, and information hierarchy while using platform-optimized interfaces:

| Architecture Layer | Web (`apps/web`) | Mobile (`apps/mobile`) |
| :--- | :--- | :--- |
| **Theme System** | `tokens.css`, `theme.css`, `ThemeContext` | `tokens.ts`, `themes.ts`, `ThemeContext` |
| **Cosmic Canvas** | `CosmicBackdrop`, `SpaceVideoHero` | `MobileCosmicBackdrop` |
| **Page Headers** | `PageIntro`, `SectionHeader` | `MobilePageIntro`, `MobileSectionHeader` |
| **Card Primitives** | `LearningCard`, `MissionCard`, `JourneyCard` | `MobileLearningCard` (44pt touch minimum) |
| **Metrics** | `MetricCard` | `MobileMetricCard` |
| **Badges** | `StatusBadge` | `MobileStatusBadge` |
| **UX States** | `ExperienceStates` | `MobileExperienceStates` |
| **Navigation** | `AppSidebar`, `DEFAULT_NAV_GROUPS` | `MobileBottomNav`, `MOBILE_PRODUCT_AREAS` |

---

### 8. Globalization & RTL Readiness

- **Bidirectional Layout**: All layout primitives use logical flex alignment (`flex-start`, `flex-end`, `space-between`) and relative margins, allowing seamless mirroring in RTL languages (Urdu, Arabic).
- **Font Scaling Tolerance**: Typography uses relative units (`rem`, `em`, `allowFontScaling={true}`, `maxFontSizeMultiplier={1.8}`) ensuring layouts do not clip when text scales up to 180%.
- **Text Expansion**: Containers are designed with flexible wrapping (`flex-wrap: wrap`) to tolerate language expansion in translations (e.g. German, French).

---

### 9. Verification Status Categorization

- **A. IMPLEMENTED**:
  - Space Media Architecture: `apps/web/lib/media/` (`types.ts`, `registry.ts`, `useSpaceMedia.ts`, `SpaceVideoHero.tsx`, `index.ts`).
  - Mobile Media Parity: `apps/mobile/src/media/` (`types.ts`, `registry.ts`, `index.ts`).
  - Product Information Architecture: `apps/web/lib/navigation/` (`productAreas.ts`, `index.ts`).
  - Mobile Navigation Parity: `apps/mobile/src/navigation/` (`productAreas.ts`, `index.ts`).
  - Web Experience Primitives: `apps/web/lib/experience/` (`types.ts`, `ReadabilityOverlay.tsx`, `CosmicBackdrop.tsx`, `StatusBadge.tsx`, `PageIntro.tsx`, `SectionHeader.tsx`, `MetricCard.tsx`, `LearningCard.tsx`, `MissionCard.tsx`, `JourneyCard.tsx`, `ResponsiveGrid.tsx`, `ContentRail.tsx`, `ExperienceStates.tsx`, `index.ts`).
  - Mobile Experience Primitives: `apps/mobile/src/experience/` (`types.ts`, `MobileStatusBadge.tsx`, `MobileCosmicBackdrop.tsx`, `MobilePageIntro.tsx`, `MobileSectionHeader.tsx`, `MobileMetricCard.tsx`, `MobileLearningCard.tsx`, `MobileExperienceStates.tsx`, `index.ts`).
  - Reference Documentation: `docs/LYCEUM_GLOBAL_EXPERIENCE_ARCHITECTURE.md`.
  - Static Verification Script: `scripts/verify_global_experience_architecture.mjs`.

- **B. STATICALLY VERIFIED**:
  - `verify_global_experience_architecture.mjs`: PASSED (0 errors).
  - `verify_tokens_syntax.mjs`: PASSED (0 errors).
  - `verify_accessibility_foundation.mjs`: PASSED (0 errors).
  - `verify_application_shell.mjs`: PASSED (0 errors).
  - `verify_settings_control_center.mjs`: PASSED (0 errors).
  - Native TypeScript syntax checks on all new modules: PASSED (0 errors).

- **C. RUNTIME VERIFIED**:
  - **EXPLICITLY NOT EXECUTED**.
  - No live backend servers, browser end-to-end sessions, or mobile simulator runtimes were launched.
  - Runtime verification remains explicitly unexecuted.

- **D. NOT VERIFIED / FUTURE**:
  - Full page-by-page visual redesign migrations (intentionally scoped to future Phase 2+ learning system tasks).
  - Live video streaming on physical mobile hardware under low-bandwidth networks.
