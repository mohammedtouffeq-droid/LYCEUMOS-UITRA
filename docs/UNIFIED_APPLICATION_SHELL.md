# LYCEUM — UNIVERSAL LEARNING OS
## Unified Application Shell + Layout Architecture (Phase 1 / Task 1.3)

---

### Executive Overview

Lyceum is a long-term, production-grade Global Learning OS designed for learners, educators, and institutions globally across Web and Mobile. This document defines the unified application shell and layout architecture established in **Phase 1 / Task 1.3**.

The architecture establishes a flexible, compositional structural foundation built directly on the **Phase 1 / Task 1.1 Deep Design Tokens & Theme Foundation** and **Phase 1 / Task 1.2 Accessibility Foundation & Focus Management**, while preserving the canonical V23 codebase, NASA-inspired celestial visual identity, existing navigation routes, and all runtime business logic.

---

### 1. Conceptual Compositional Model

The Lyceum application shell avoids rigid, single-page hardcoding by organizing layout responsibilities into modular, pluggable primitives:

```
Lyceum Application Root
 ├── I18nProvider (Global localization)
 ├── ThemeProvider (Tokens, palettes, high-contrast, reduced motion)
 ├── LiveRegionProvider (Screen-reader live region announcements)
 └── ShellProvider (Layout mode, drawer state, contextual slots, overlays)
      │
      ├── Accessibility Layer (SkipToContent, live aria-live regions)
      ├── Ambient Canvas (SpaceBackground / CelestialStage)
      ├── Navigation Layer
      │    ├── Web Desktop: AppSidebar (Primary collapsible groups)
      │    ├── Web Mobile Viewport: AppSidebar Drawer + MobileBottomNav
      │    └── Mobile (React Native): MobileBottomNav (Accessible Tablist)
      ├── Content Region (MainContent / ScreenContainer)
      │    ├── Header / Topbar (AppHeader / MobileHeader)
      │    ├── System Status / Usage Banners
      │    ├── Primary Content Area (ContentContainer)
      │    └── Contextual / Secondary Panel (LayoutSplit / sidecar)
      └── Overlay Layer (OverlayLayer / MobileOverlayLayer with FocusTrap)
```

---

### 2. Web Application Shell (`apps/web`)

#### 2.1 Layout Modes

The Web Shell supports four explicit layout modes managed via `ShellContext` and `useShell`:

| Layout Mode | Purpose & Behavior | Header | Sidebar | Main Content Layout |
| :--- | :--- | :--- | :--- | :--- |
| **`default`** | Standard platform views (Dashboard, Curriculum, Practice, Tutor) | Full topbar | Fixed 250px (Desktop), Drawer (Mobile) | Margin left 250px on desktop; single `<main>` landmark |
| **`minimal`** | Auth & public flows (`/login`, password recovery, landing) | Minimal / brand-focused | Hidden (`display: none`) | Margin 0, centered, landmark safe (`<div>` container prevents duplicate `<main>` with auth page) |
| **`immersive`** | Exam sprints, live classroom video calls, interactive camera canvas | Collapsed / hidden chrome | Hidden | Full-bleed viewport, margin 0, zero padding |
| **`focused`** | Deep reading / distraction-free study | Reading-mode toggle | Collapsed compact width (72px) | Enhanced line height (1.7–1.85em), max-width 840px |

#### 2.2 Web Primitives (`apps/web/lib/shell/`)

- **`ShellContext.tsx` & `useShell.ts`**:
  Manages shell state: `layoutMode`, `sidebarOpen`, `readingMode`, `secondaryContent`, and `overlayContent`. Automatically provisions route-aware default modes (e.g. `/login` defaults to `minimal`, `/call/*` defaults to `immersive`).
- **`AppHeader.tsx`**:
  Topbar with responsive drawer trigger button (`aria-expanded`, `aria-controls="primary-navigation"`), eyebrow, title, `ThemePicker`, `LanguageSwitcher`, reading mode toggle, and real-time session status pill.
- **`AppSidebar.tsx`**:
  Primary desktop sidebar and mobile drawer. Features NASA brand mark, accessible drawer close button with focus trap / Esc key dismissal, five collapsible navigation groups (`Learn`, `Intelligence`, `Explore`, `Community`, `Manage`), active page highlighting (`aria-current="page"`), and bottom utilities.
- **`MainContent.tsx`**:
  Primary landmark container. Dynamically renders `<main id="main-content" tabIndex={-1}>` for default views, and switches to `<div>` in `minimal` mode when pages provide their own `<main>` tag. Supports split-layout secondary panels.
- **`ContentContainer.tsx`**:
  Standardized content wrapper offering size variants: `narrow` (840px), `default` (1500px), `wide` (1800px), and `full` (100%).
- **`PageHeader.tsx` & `PageSection.tsx`**:
  Semantic header and section primitives providing consistent typography hierarchy, subtitles, and action clusters without ad-hoc inline styles.
- **`MobileBottomNav.tsx`**:
  Sticky bottom navigation bar for mobile web viewports (`@media(max-width:900px)`), rendering primary tabs with safe-area padding and accessible link semantics.
- **`OverlayLayer.tsx`**:
  Global dialog/modal container integrated with Task 1.2 `FocusTrap`, dark backdrop blur, and accessible Esc key dismissal.
- **`AppShell.tsx`**:
  Top-level compositional shell unifying all primitives.

---

### 3. Mobile Application Shell (`apps/mobile`)

#### 3.1 Mobile Architecture

The mobile shell decouples monolithic screen rendering into modular layout primitives in `apps/mobile/src/shell/`:

- **`MobileAppShell.tsx`**:
  Root container managing React Native `SafeAreaView`, theme token background (`theme.colors.bg.canvas`), assertive accessibility alerts (`limitMessage`), viewport body, bottom navigation, and modal overlay slots.
- **`MobileHeader.tsx`**:
  Reusable screen header with tokenized surface background, eyebrow, truncated title, and customizable left/right action slots with dynamic font scaling.
- **`MobileBottomNav.tsx`**:
  Accessible tab bar conforming to WCAG and mobile accessibility guidelines:
  - `accessibilityRole="tablist"` container.
  - Tab items with `accessibilityRole="tab"`, `accessibilityState={{selected}}`, and `accessibilityHint`.
  - Guaranteed minimum touch targets of 44x44 points.
  - Theme token color binding (`theme.colors.nav.active`, `theme.colors.nav.muted`, `theme.colors.nav.bg`).
  - Dynamic font scaling enabled with `maxFontSizeMultiplier={1.8}`.
- **`ScreenContainer.tsx`**:
  Content wrapper supporting both fixed viewports and vertical `ScrollView` with standardized token padding.
- **`MobileOverlayLayer.tsx`**:
  Accessible modal/sheet overlay host with transparent backdrop dismiss and modal accessibility hints.

---

### 4. Responsive Layout Strategy & Breakpoints

Lyceum uses a centralized breakpoint system avoiding arbitrary page-level media queries:

| Device Category | Viewport Width | Sidebar Behavior | Header Behavior | Bottom Nav |
| :--- | :--- | :--- | :--- | :--- |
| **Desktop / Ultrawide** | > 1024px | Fixed left 250px | Standard topbar | Hidden |
| **Tablet Landscape** | 901px – 1024px | Fixed left 250px | Standard topbar | Hidden |
| **Tablet Portrait / Mobile** | <= 900px | Hidden by default; Slides in as accessible drawer modal | Sticky topbar with hamburger toggle | Visible (`.mobile-nav`) |
| **Compact Phone** | <= 600px | Hidden by default; Slides in as accessible drawer modal | Compact actions, smaller heading clamp | Visible (`.mobile-nav`) |

CSS custom properties and primitives ensure that margins, paddings, and grid columns adapt predictably across these tiers.

---

### 5. Accessibility Integration (Phase 1 / Task 1.2 Contract)

The shell architecture preserves and strengthens the Accessibility Foundation:

1. **Skip Navigation**:
   Every web shell view includes `<SkipToContent />` as the first focusable element, targeting `<main id="main-content">`.
2. **Landmark Uniqueness**:
   Web pages avoid duplicate `<main>` landmarks. In `minimal` layout mode, `MainContent` renders a landmark-neutral `<div>` so child auth forms (such as `login/page.tsx`'s `<main className="auth-page">`) do not conflict.
3. **Keyboard & Focus Management**:
   The mobile navigation drawer traps focus when opened, autofocuses the close button, traps `Tab` cycles, and restores focus to the invoking trigger upon closing via button or `Escape` key.
4. **Mobile Tablist Semantics**:
   The mobile tab bar explicitly uses `accessibilityRole="tablist"` and `accessibilityRole="tab"` with `accessibilityState={{selected}}`, satisfying screen reader navigation protocols.
5. **Reduced Motion**:
   All celestial drifting animations, transitions, and overlays respect `prefers-reduced-motion: reduce` and pause background canvas movement automatically.

---

### 6. Theme Integration (Phase 1 / Task 1.1 Contract)

The shell primitives consume design tokens exclusively:
- Backgrounds: `var(--ly-color-bg-canvas)`, `var(--ly-color-bg-surface)` / `theme.colors.bg.*`
- Borders & Lines: `var(--ly-color-border-subtle)`, `var(--line)` / `theme.colors.border.*`
- Typography: `var(--ly-font-family-sans)` / `theme.typography.*`
- Nav states: `theme.colors.nav.active`, `theme.colors.nav.muted`
- Focus states: `var(--ly-color-focus-ring)` / `*:focus-visible` outline

---

### 7. Guidelines for Future Feature Modules

When building new features, learning modules, or tools in subsequent tasks:

1. **Do not create custom page wrappers**:
   Rely on `AppShell` or the default layout provided by `RootLayout`.
2. **Configure layout modes declaratively**:
   Use `const { setLayoutMode } = useShell();` or pass `mode="immersive" | "minimal" | "focused"` to `AppShell`.
3. **Use ContentContainer for width constraints**:
   - Long-form reading, essays, forms: `<ContentContainer size="narrow">`
   - Dashboards, curriculums, card grids: `<ContentContainer size="default">`
   - Data visualizers, graphs: `<ContentContainer size="wide">`
   - Full-bleed canvas, 3D scenes: `<ContentContainer size="full">`
4. **Standardize page headers**:
   Use `<PageHeader title="..." eyebrow="..." description="..." actions={...} />`.
5. **Use OverlayLayer for dialogs**:
   Open modals through `const { openOverlay } = useShell(); openOverlay(<MyDialog />);` to inherit automatic focus management, backdrop blur, and Esc handling.

---

### 8. Implementation Status

- **Implemented**:
  - `apps/web/lib/shell/`: `ShellContext`, `useShell`, `AppHeader`, `AppSidebar`, `MainContent`, `ContentContainer`, `PageHeader`, `PageSection`, `MobileBottomNav`, `OverlayLayer`, `AppShell`, `index.ts`.
  - `apps/mobile/src/shell/`: `MobileAppShell`, `MobileHeader`, `MobileBottomNav`, `ScreenContainer`, `MobileOverlayLayer`, `index.ts`.
  - `apps/web/components/Shell.tsx`: refactored to compose new shell architecture.
  - `apps/mobile/App.tsx`: refactored to compose mobile shell primitives.
  - `apps/web/app/globals.css`: centralized layout classes, layout modes, and container tokens.
  - Static verification script: `scripts/verify_application_shell.mjs`.
- **Preserved**:
  - All 40+ web routes and 11 mobile screens.
  - Real-time session usage start and 30-second heartbeat API timers.
  - NASA-inspired celestial visual canvas (`SpaceBackground`, `CelestialStage`).
  - Internationalization keys and LanguageSwitcher.
  - Design token suites and theme switching.
- **Future Migration Tasks**:
  - Individual internal screens currently using ad-hoc `.page-stack` or inline headers can adopt `<PageHeader>` and `<PageSection>` during their respective feature phases.
