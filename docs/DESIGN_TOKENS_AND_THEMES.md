# Lyceum — Universal Learning OS
## Design Token & Theme System Foundation
**Phase 1 / Task 1.1 Engineering Documentation**

---

### 1. Philosophy & Architectural Principles

Lyceum is a production-grade, global universal learning platform spanning Web (`apps/web`) and Mobile (`apps/mobile`).
Design tokens in Lyceum are **engineering requirements**, not cosmetic polish.

1. **Shared Semantic Taxonomy**: While implementation syntax differs between CSS custom properties on Web and JavaScript objects on React Native, both platforms share the exact same conceptual token hierarchy and semantic meaning.
2. **Layered Token Architecture**:
   - **Primitives**: Raw scale values (e.g. `spacing[4] = 16px`, `fontSize.lg = 18px`).
   - **Semantic Tokens**: Role-based decisions (e.g. `--ly-color-surface-default`, `--ly-color-text-primary`, `--ly-color-border-subtle`).
   - **Component Styles**: UI elements reference semantic tokens rather than raw colors or numbers.
3. **Themes Override Semantic Bindings, Never Primitives**: A theme changes *which* primitive a semantic token points to, without rewriting component markup.

---

### 2. Supported Themes

Lyceum provides three foundational themes and two optional ambient variants:

| Theme ID | Name | Role | Visual Direction |
|---|---|---|---|
| `midnight` (alias `cinematic`) | Midnight Space | Default | Deep obsidian (`#010205`), celestial accents, luminous indigo primary (`#91a7ff`). |
| `white-nebula` (alias `light`) | White Nebula | Light Workspace | High-contrast, clean day & classroom workspace (`#f2f4f7`), crisp dark typography (`#121821`), vibrant primary (`#3b5cd6`). |
| `graphite` (alias `dark`) | Graphite | Dark Workspace | Muted dark workspace with focused slate surfaces (`#07080a`), free of space canvas textures. |
| `blue-orbit` | Blue Orbit | Ambient Variant | Cool cyan/blue cosmic ambiance (`#020711`), electric blue primary (`#68a6ff`). |
| `aurora` | Aurora | Ambient Variant | Deep-space emerald & teal aurora atmosphere (`#010706`), mint primary (`#71e4c4`). |

---

### 3. Web Token Architecture (`apps/web`)

#### Files:
- [tokens.css](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/styles/tokens.css): Primitive scales, motion tokens, focus standards, and semantic defaults.
- [theme.css](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/styles/theme.css): Theme rules bound to `[data-lyceum-theme="..."]`, high-contrast overrides, and RTL helpers.
- [tokens.ts](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/lib/theme/tokens.ts): TypeScript types, theme catalog, and `tokens` object for typed inline styles.
- [ThemeContext.tsx](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/lib/theme/ThemeContext.tsx): React Client Provider with local persistence (`localStorage`) and SSR safety.
- [useTheme.ts](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/lib/theme/useTheme.ts): Hook returning `{ theme, setTheme, isDark, isLight, isCinematic, tokens }`.

#### Web CSS Usage:
```css
/* In component styles or global css */
.my-card {
  background: var(--ly-color-surface-default);
  border: 1px solid var(--ly-color-border-default);
  border-radius: var(--ly-radius-lg);
  padding: var(--ly-space-5);
  color: var(--ly-color-text-primary);
  box-shadow: var(--ly-shadow-md);
  transition: var(--ly-transition-color);
}

.my-card:hover {
  border-color: var(--ly-color-card-border-hover);
  transform: translateY(-2px);
}
```

#### Web React/TypeScript Usage:
```tsx
import { useTheme } from '../lib/theme';

export function ExampleWidget() {
  const { theme, setTheme, isDark, tokens } = useTheme();

  return (
    <div style={{ color: tokens.color.text.primary, padding: tokens.space[4] }}>
      Current theme: {theme}
      <button onClick={() => setTheme(isDark ? 'white-nebula' : 'midnight')}>
        Toggle Light/Dark
      </button>
    </div>
  );
}
```

---

### 4. Mobile Token Architecture (`apps/mobile`)

#### Files:
- [tokens.ts](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/mobile/src/theme/tokens.ts): Mobile token scales (spacing, typography, radius, shadows, motion).
- [themes.ts](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/mobile/src/theme/themes.ts): Core theme palettes conforming to `LyceumMobileTheme`.
- [ThemeContext.tsx](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/mobile/src/theme/ThemeContext.tsx): ThemeProvider using existing `expo-secure-store` with safe in-memory fallback.
- [useTheme.ts](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/mobile/src/theme/useTheme.ts): Hook returning `{ theme, tokens, themeId, setThemeId, isDark }`.

#### Mobile React Native Usage:
```tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme';

export function ExampleScreen() {
  const { theme, tokens } = useTheme();

  return (
    <View style={[styles.card, {
      backgroundColor: theme.colors.card.bg,
      borderColor: theme.colors.card.border,
      padding: tokens.spacing[4],
      borderRadius: tokens.radius.lg,
    }]}>
      <Text style={{
        color: theme.colors.text.primary,
        fontSize: tokens.typography.fontSize.lg,
        fontWeight: tokens.typography.fontWeight.bold,
      }}>
        Card Title
      </Text>
      <Text style={{
        color: theme.colors.text.muted,
        fontSize: tokens.typography.fontSize.sm,
        marginTop: tokens.spacing[1],
      }}>
        Card description using theme tokens
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
});
```

---

### 5. Accessibility, Contrast & Reduced-Motion

1. **Contrast Standards**:
   - Primary text in all themes maintains high contrast against their respective backgrounds (e.g. `#f7f9ff` on `#010205` in Midnight; `#121821` on `#f2f4f7` in White Nebula).
   - High-contrast mode can be explicitly triggered by system preference (`@media (prefers-contrast: more)`) or by setting `[data-lyceum-contrast="high"]`.
2. **Focus Visibility**:
   - Focus rings use `--ly-color-focus-ring` with `--ly-focus-ring-width: 3px` and `--ly-focus-ring-offset: 2px`.
   - All interactive elements use `*:focus-visible` to prevent keyboard focus traps.
3. **Reduced Motion**:
   - When `@media (prefers-reduced-motion: reduce)` is active, motion durations are clamped to `0.001ms`, removing transitions and infinite loops for users with vestibular sensitivity.

---

### 6. RTL & Localization Readiness

- The design tokens support directional-agnostic logical properties (such as `padding-inline` and `margin-inline`).
- When `dir="rtl"` is applied (e.g. for Urdu language support in `i18n.tsx`), directional flow aligns automatically without hardcoded `left`/`right` overrides.

---

### 7. Engineering Governance Rules

#### Rule 1: No Arbitrary Raw Colors
- **FORBIDDEN**: `color: #5b4df7;`, `background: #010205;` in feature components.
- **REQUIRED**: `color: var(--ly-color-text-primary);`, `background: var(--ly-color-bg-canvas);`.

#### Rule 2: No Ad-hoc Magic Spacing
- **FORBIDDEN**: `margin: 17px;`, `padding: 23px;`.
- **REQUIRED**: Use scale values: `--ly-space-4` (16px), `--ly-space-5` (20px), `--ly-space-6` (24px).

#### Rule 3: Adding New Tokens
1. Propose the token at the semantic level first. Ask: *Does this represent a reusable design intent?*
2. If yes, add default definition to [tokens.css](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/styles/tokens.css).
3. Add theme mappings across all themes in [theme.css](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/styles/theme.css) and [themes.ts](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/mobile/src/theme/themes.ts).
4. Update TypeScript definitions in [tokens.ts](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/lib/theme/tokens.ts) and [tokens.ts](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/mobile/src/theme/tokens.ts).
