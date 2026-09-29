# LYCEUM — UNIVERSAL LEARNING OS
## Settings + Control Center Architecture (Phase 1 / Task 1.4)

---

### Executive Summary

The **Lyceum Settings + Control Center** is a core product subsystem designed to manage user preferences, application behaviors, learning personalization, AI models, accessibility, and security across **Web (`apps/web`)** and **Mobile (`apps/mobile`)**.

Rather than an arbitrary collection of detached toggles or page-by-page preferences, the system establishes a **centralized settings registry, typed category taxonomy, and uniform state/persistence boundaries** built directly on:
- **Phase 1 / Task 1.1**: Design Tokens & Theme Foundation (`useTheme`, `tokens.css`, `theme.css`)
- **Phase 1 / Task 1.2**: Accessibility Foundation (`VisuallyHidden`, `LiveRegion`, `FocusTrap`, form primitives, reduced motion)
- **Phase 1 / Task 1.3**: Unified Application Shell (`AppShell`, `MainContent`, `ContentContainer`, `PageHeader`, `MobileAppShell`)

---

### 1. Conceptual Architecture & Taxonomy

The Control Center organizes all product configuration into 11 distinct categories:

```
Lyceum Control Center
│
├── Account & Identity       (Profile, public display, bio, verified status)
├── Appearance               (Theme palettes, reading mode, visual density, system theme)
├── Language & Region        (Language selection, timezone, academic calendar, RTL layout)
├── Accessibility            (Reduced motion, font scaling, high contrast, screen reader hints)
├── Learning Controls        (Study goals, Pomodoro focus timer, bookmarks, adaptive signals)
├── AI Brain                 (Model routing, voice accent, speech pace, tutor persona, sensitivity)
├── Notifications            (Email, push, course updates, AI reminders, security alerts)
├── Privacy & Visibility     (Profile discovery, field privacy, ghost mode, incognito aliases)
├── Security & Access        (2FA authenticator, active sessions, logout everywhere, audit log)
├── Data & Rights            (Data portability export preview, account deletion boundary)
└── Parent & Institution     (Minor safety curfews, creator marketplace, enterprise LTI)
```

---

### 2. Shared Semantic Model (Web & Mobile Parity)

Web and Mobile share identical category IDs, item definitions, and persistence boundaries while utilizing platform-appropriate user interfaces:

| Category ID | Semantic Meaning | Web Implementation | Mobile Implementation |
| :--- | :--- | :--- | :--- |
| **`account`** | Learner identity & verification | Profile form, avatar, bio, verification request | Token identity summary, Web Control Center deep link |
| **`appearance`** | Visual presentation & typography | Palette selector, reading mode, system theme (Task 1.1) | Native palette picker, theme switching |
| **`language`** | Interface locale & calendar | Language selector (`en`, `hi`, `ur`), timezone, RTL | Language preference summary, regional format |
| **`accessibility`** | Assistive preferences | Reduced motion, font scale, high contrast, ARIA hints | Native reduce motion switch, screen reader hints |
| **`learning`** | Personal study controls | Pomodoro focus session, bookmarks, learning signals | Study target summary, focus session launcher |
| **`ai`** | AI Tutor interaction style | Model provider, persona, voice accent, speed, sensitivity | Persona, accent, speech speed preference display |
| **`notifications`** | Communication signals | Email, push, course updates, AI tutor reminders | Native push & reminder notification switches |
| **`privacy`** | Exposure & visibility | Profile discovery, connection-specific ghost mode, aliases | Profile visibility toggle |
| **`security`** | Access & credential trust | TOTP 2FA setup, active sessions, logout everywhere | 2FA status, active sessions count |
| **`data`** | Portability & deletion | Export preview, Account Deletion (FUTURE / NOT CONNECTED) | Data portability summary |
| **`admin`** | Supervised safety & institutional | Minor safety curfew, creator publishing, LTI readiness | Parent safety curfew summary |

---

### 3. Registry & Search Architecture

To ensure future features do not hard-code navigation or duplicate preference definitions:
- **`SettingsRegistry.ts`** serves as the single source of truth for all setting items.
- Each item declares:
  - `id`: Unique dot-delimited identifier (e.g. `appearance.theme`, `security.2fa`).
  - `category`: Primary category bucket.
  - `label` & `description`: Localized text describing the control.
  - `scope`: Persistence boundary (`local`, `remote`, `session`, `future`).
  - `keywords`: Token array for instant registry querying.
  - `platforms`: Platform target availability (`web`, `mobile`).
- **Client-Side Query Engine (`searchSettings`)**:
  Searches across labels, descriptions, categories, and keyword tags without scraping DOM text, supporting immediate navigation to relevant controls.

---

### 4. State & Persistence Boundaries

To avoid faking functionality or misrepresenting server synchronization, every setting item belongs to a strictly documented persistence scope:

#### A. Statically Mapped Remote Backend (`scope: 'remote'`)
Statically wired to backend route contracts (static endpoint wiring; runtime verification is explicitly NOT EXECUTED):
- Profile & Bio: `PUT /api/advanced/profile`
- AI Brain Preferences: `PUT /api/advanced/ai/preferences`
- Localization: `PUT /api/advanced/preferences/localization`
- Accessibility: `PUT /api/advanced/preferences/accessibility` (strictly accessibility fields: `font_scale`, `contrast`, `screen_reader_mode`)
- Notifications: `PUT /api/advanced/preferences/notifications`
- 2FA Authenticator: `POST /api/advanced/security/2fa/setup`, `/enable`, `/disable`
- Session Management: `GET /api/advanced/security/sessions`, `POST /logout-everywhere`
- Bookmarks & Focus: `GET /api/advanced/bookmarks`, `POST /api/advanced/pomodoro`
- Privacy & Visibility: `PUT /api/identity/profile`
- Data Export: `GET /api/advanced/privacy/export`

> [!NOTE]
> Static endpoint wiring verifies that frontend HTTP requests align with existing backend API contracts. Neither new settings routes nor existing routes/screens were runtime executed or verified against a live server.

#### B. Live Local Client (`scope: 'local'`)
Managed locally in the browser or mobile client:
- Theme Selection: `localStorage.getItem('lyceum_theme')` via `ThemeContext` (Task 1.1)
- Follow System Theme: Evaluated locally via `window.matchMedia` (Web) / `useColorScheme` (Mobile) and applied via Task 1.1 `ThemeContext`
- Language Selection: `localStorage.getItem('lyceum_lang')` via `I18nProvider`
- Reading Mode: Local shell layout state via `ShellContext` (Task 1.3)
- Reduced Motion: OS media query preference linked to Task 1.2 `usePrefersReducedMotion`

#### C. Session / Runtime Only (`scope: 'session'`)
Active focus timers, search query state, and temporary in-memory forms.

#### D. Future / Platform Boundary (`scope: 'future'`)
Explicitly marked with `badge: "Future / Dedicated destructive workflow required"` or `badge: "Future / Boundary"` without fake save claims:
- **Account Deletion: FUTURE / NOT CONNECTED**.
  - Destructive account deletion execution (`DELETE /api/advanced/privacy/account`) is explicitly prohibited and disabled from the Settings UI.
  - Retained purely as architectural metadata entry (`data.delete_account`) requiring a future dedicated destructive verification workflow.
- Enterprise LTI & LMS direct sync.
- Neural BCI hardware adapters (only activates against configured hardware).

---

### 5. Integration with Phase 1 Foundations

#### Task 1.1 Theme Foundation vs Task 1.2 Accessibility Ownership Separation
- **Theme Ownership**: Theme selection, palette switching, and "Follow System Theme" behavior are strictly owned by the **Task 1.1 Theme System** (`ThemeContext`, `tokens.css`, `theme.css`).
  - Web uses `ThemeContext` and client-side `window.matchMedia` detection.
  - Mobile uses `ThemeContext` and React Native `useColorScheme`.
  - **No theme preferences are saved to `/api/advanced/preferences/accessibility`**.
- **Accessibility Ownership**: Accessibility preferences (font scale, contrast mode, screen reader mode, reduced motion) are strictly owned by the **Task 1.2 Accessibility System** (`usePrefersReducedMotion`, `LiveRegionProvider`, `FocusTrap`).
  - Accessibility API payloads send only `font_scale`, `contrast`, and `screen_reader_mode`.
- Settings UI consumes semantic color variables (`--ly-color-bg-canvas`, `--ly-color-bg-surface`, `--line`, `theme.colors.*`).

#### Task 1.2 Accessibility Foundation
- Form controls use accessible labels (`aria-label`, `<label className="label">`).
- Custom switches utilize `<label className="switch">` with semantic `<input type="checkbox">` and visible focus outlines (`*:focus-visible`).
- Save feedback is announced politely using `role="status"` and `aria-live="polite"`.
- Mobile touch targets strictly respect the 44x44 pt minimum.
- Dynamic font scaling is enforced (`allowFontScaling={true}`, `maxFontSizeMultiplier={1.8}`).

#### Task 1.3 Unified Application Shell
- Web Settings renders inside `AppShell` with `ContentContainer size="wide"` and standardized `PageHeader`.
- Mobile Settings renders inside `MobileAppShell` and `ScreenContainer`.
- Avoids duplicate `<main>` landmarks.

---

### 6. Verification Status Categorization

- **A. IMPLEMENTED**:
  - Web Settings Primitives: `SettingsRegistry`, `SettingsContext`, `useSettings`, `SettingsLayout`, `SettingsNavigation`, `SettingsSection`, `SettingsGroup`, `SettingsRow`, `SettingsToggle`, `SettingsSelect`, `SettingsSearch`, `SettingsSaveState`, `index.ts`.
  - Web Settings Route: `apps/web/app/settings/page.tsx` integrating all 11 categories.
  - Mobile Settings Primitives: `types.ts`, `SettingsRegistry`, `MobileSettingsList`, `MobileSettingsDetail`, `MobileSettingsRow`, `MobileSettingsToggle`, `index.ts`.
  - Mobile Settings Screen: `apps/mobile/src/screens/SettingsScreen.tsx` integrated into `apps/mobile/App.tsx`.
  - Account Deletion Safety: Account deletion entry is marked `Future / Dedicated destructive workflow required` and `FUTURE / NOT CONNECTED`. Destructive `DELETE /api/advanced/privacy/account` execution is completely removed and prohibited from Settings UI.
  - Theme vs Accessibility Separation: Theme selection and OS appearance matching are strictly owned by Task 1.1 theme system (`ThemeContext`). Accessibility preferences are strictly owned by Task 1.2. No theme state is stored in `/api/advanced/preferences/accessibility`.
  - Documentation: `docs/SETTINGS_CONTROL_CENTER.md`.
  - Static Verification Script: `scripts/verify_settings_control_center.mjs`.

- **B. STATICALLY VERIFIED**:
  - `verify_settings_control_center.mjs`: PASSED (0 errors).
  - `verify_tokens_syntax.mjs`: PASSED (0 errors).
  - `verify_accessibility_foundation.mjs`: PASSED (0 errors).
  - `verify_application_shell.mjs`: PASSED (0 errors).
  - TypeScript Native Checks: PASSED (0 errors).
  - Static endpoint wiring and contract signatures verified against existing backend schemas.

- **C. RUNTIME VERIFIED**:
  - **EXPLICITLY NOT EXECUTED**.
  - No live backend servers, browser end-to-end sessions, or mobile simulator runtimes were launched.
  - Neither new settings routes nor existing routes/screens are claimed to be runtime-verified.

- **D. NOT VERIFIED / FUTURE / BOUNDARY**:
  - Account Deletion: FUTURE / NOT CONNECTED. Requires dedicated destructive workflow with offline verification; destructive execution via `DELETE /api/advanced/privacy/account` is explicitly prohibited and disabled from the Settings UI.
  - Runtime verification of API responses with live backend server: EXPLICITLY NOT EXECUTED.
  - Enterprise LTI direct sync with live institutional LMS servers (architectural boundary).
  - Live TOTP QR scanning on a physical smartphone (endpoint is statically mapped only).
