# Lyceum — Universal Learning OS
## Centralized Accessibility Foundation & Focus Management
**Phase 1 / Task 1.2 Engineering Documentation**

---

### 1. Architectural Philosophy

Lyceum serves global learners across Web and Mobile. Accessibility is an architectural foundation and engineering requirement, not cosmetic polish or late-stage retrofits.

#### Core Principles:
1. **Shared Semantics, Platform-Native APIs**:
   - Web leverages semantic HTML5, ARIA attributes, and CSS focus tokens.
   - Mobile leverages React Native's native accessibility props (`accessibilityRole`, `accessibilityState`, `AccessibilityInfo`).
   - Both platforms maintain identical conceptual hierarchy:
     - **Web**: `label` → `description` → `state/role` → `action`
     - **Mobile**: `label` → `hint` → `role/state` → `action`
2. **Predictable Focus & Zero Unintentional Traps**:
   - Keyboard users can navigate all interactive controls via `Tab` and `Shift+Tab`.
   - Focus is only intentionally trapped inside active modal/dialog contexts (`FocusTrap`).
   - Focus is returned to the invoking trigger when modals close.
3. **Calm, High-Signal Announcements**:
   - Screen reader announcements must not spam every streaming AI token.
   - Announcements indicate meaningful state transitions: generation started, response ready, validation failed, route changed.

---

### 2. Web Accessibility Architecture (`apps/web`)

Module Path: [`apps/web/lib/accessibility/`](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/lib/accessibility/)

#### Primitives & Hooks

| Primitive | Path | Purpose |
|---|---|---|
| `<VisuallyHidden>` | `VisuallyHidden.tsx` | Exposes content exclusively to screen readers using standard CSS clipping. Supports `isFocusable` for skip links. |
| `<SkipToContent>` | `SkipToContent.tsx` | Allows keyboard users to jump directly past repetitive navigation to `#main-content`. Positioned with focus tokens. |
| `<LiveRegionProvider>` & `useAnnounce()` | `LiveRegion.tsx` | Centralized off-screen ARIA live regions for `polite` and `assertive` announcements. |
| `<FocusTrap>` & `useFocusTrap()` | `FocusTrap.tsx` | Traps keyboard focus inside modals/dialogs, handles `Escape` key, and restores focus on exit. |
| `usePrefersReducedMotion()` | `usePrefersReducedMotion.ts` | Listens to `(prefers-reduced-motion: reduce)` media query for programmatic animation dampening. |
| `useAIAccessibility()` | `useAIAccessibility.ts` | Manages AI Tutor and streaming responses cleanly without flooding screen readers with token updates. |
| `<FormField>`, `<FormLabel>`, `<FormDescription>`, `<FormError>` | `form.tsx` | Auto-wires `htmlFor`, `aria-describedby`, `aria-invalid`, `aria-required`, and `role="alert"`. |

#### Web Usage Examples:

##### A. Accessible Form Field
```tsx
import { FormField, FormLabel, FormDescription, FormError, useFormField } from '../lib/accessibility';

function EmailInput({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <FormField isRequired isInvalid={Boolean(error)}>
      <FormLabel>Email Address</FormLabel>
      <FormDescription>We will send a single-use verification code.</FormDescription>
      <InputControl value={value} onChange={onChange} />
      {error && <FormError>{error}</FormError>}
    </FormField>
  );
}

function InputControl({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const fieldProps = useFormField();
  return (
    <input
      type="email"
      value={value}
      onChange={e => onChange(e.target.value)}
      className="input"
      {...fieldProps}
    />
  );
}
```

##### B. Modal with Focus Trap
```tsx
import { FocusTrap } from '../lib/accessibility';

function StudyModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;

  return (
    <FocusTrap active={isOpen} onEscape={onClose} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="card">
        <h2 id="modal-title">Study Session</h2>
        <button onClick={onClose}>Close</button>
      </div>
    </FocusTrap>
  );
}
```

##### C. Accessible AI Streaming Response
```tsx
import { useAIAccessibility } from '../lib/accessibility';

function AITutorChat() {
  const { startGenerating, completeGeneration, setError, aiContainerProps, isGenerating } = useAIAccessibility({
    serviceName: 'AI Tutor',
  });

  async function handleSend(prompt: string) {
    startGenerating();
    try {
      // streaming logic...
      completeGeneration("Summary of response...");
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <div {...aiContainerProps}>
      {isGenerating && <span className="spinner" aria-hidden="true" />}
      {/* streamed message content */}
    </div>
  );
}
```

---

### 3. Mobile Accessibility Architecture (`apps/mobile`)

Module Path: [`apps/mobile/src/accessibility/`](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/mobile/src/accessibility/)

#### Primitives & Helpers

| Helper | Path | Purpose |
|---|---|---|
| `makeAccessibleProps()` | `accessibilityHelpers.ts` | Builds standard React Native accessibility props (`label`, `hint`, `role`, `state`, `value`). |
| `minTouchTargetStyle` | `accessibilityHelpers.ts` | Enforces minimum 44x44 point touch target dimensions per Apple HIG / Google Material standards. |
| `scalableTextProps` | `accessibilityHelpers.ts` | Applies `allowFontScaling: true` and `maxFontSizeMultiplier: 2.0` to preserve dynamic type legibility. |
| `useMobileAnnounce()` | `useMobileAnnounce.ts` | Calls `AccessibilityInfo.announceForAccessibility` for VoiceOver & TalkBack announcements. |
| `usePrefersReducedMotion()` | `usePrefersReducedMotion.ts` | Detects device reduce-motion preferences via `AccessibilityInfo.isReduceMotionEnabled()`. |
| `useMobileAIAccessibility()` | `useMobileAIAccessibility.ts` | Mobile AI Tutor status management without streaming speech collision. |
| `<AccessibleFormField>` | `AccessibleFormField.tsx` | Mobile form container with accessible labels, hints, and error alerts. |

#### Mobile Usage Example:

```tsx
import React from 'react';
import { Pressable, Text } from 'react-native';
import { makeAccessibleProps, scalableTextProps, minTouchTargetStyle } from '../accessibility';
import { useTheme } from '../theme';

export function AccessibleButton({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[minTouchTargetStyle, { backgroundColor: theme.colors.primary.base, borderRadius: 10 }]}
      {...makeAccessibleProps({
        label: title,
        role: 'button',
        state: { disabled: Boolean(disabled) },
      })}
    >
      <Text style={{ color: theme.colors.primary.contrast, fontWeight: '700' }} {...scalableTextProps}>
        {title}
      </Text>
    </Pressable>
  );
}
```

---

### 4. AI Experience Accessibility Rules

1. **Do NOT Announce Every Token**:
   - Streaming tokens arriving every 20-50ms create incomprehensible audio chatter on screen readers.
   - Screen reader users must be notified when generation begins (`status === 'generating'`) and when it finishes (`status === 'complete'`).
2. **Expose Content Region cleanly**:
   - Use `role="region"` and `aria-label="AI Tutor conversation"`.
   - Set `aria-busy="true"` only while actively streaming, and toggle to `false` when finished.
3. **Preserve User Control**:
   - Always provide an accessible "Stop generation" button with clear keyboard access (`Escape` or space-activated button).

---

### 5. Keyboard Navigation & Visible Focus

- **No Keyboard Traps**: Keyboard users can freely tab into and out of standard content blocks.
- **Visible Focus Rings**:
  - Web uses `:focus-visible` with `outline: var(--ly-focus-ring-width, 3px) solid var(--ly-color-focus-ring)`.
  - Offset is set to `2px` to prevent focus rings from overlapping element borders.
- **Skip Links**: Positioned off-screen and animated into view upon keyboard focus, pointing to `<main id="main-content">`.

---

### 6. RTL and Localization Readiness

- Accessibility labels and skip-link targets utilize logical layout concepts (`marginInlineStart`, `dir="rtl"`).
- Screen reader announcements support multilingual strings dynamically provided via `i18n.tsx`.

---

### 7. Governance & Quality Standards

1. **Every Interactive Element Must Have an Accessible Name**:
   - Buttons without text (e.g. icon-only buttons) must include `aria-label` or `accessibilityLabel`.
2. **Never Convey Meaning by Color Alone**:
   - Status indicators (e.g. success pills, error messages) must pair color with text, icon, or explicit badge labels.
3. **Foundation Status Disclaimer**:
   - This task delivers the architectural primitives and foundation.
   - Official WCAG AAA compliance requires comprehensive end-to-end device testing with assistive software (NVDA, JAWS, VoiceOver, TalkBack) across all user flows.
