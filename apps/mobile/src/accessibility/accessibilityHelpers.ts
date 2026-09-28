/**
 * Lyceum — Universal Learning OS
 * Mobile Accessibility Foundation Helpers (React Native)
 * Phase 1 / Task 1.2
 *
 * Utilizes native React Native accessibility APIs and adheres to WCAG / Apple HIG / Android guidelines.
 */

import type {AccessibilityRole, AccessibilityState, AccessibilityValue} from 'react-native';

/**
 * Standard minimum touch target dimension (44x44 pt on iOS / 48x48 dp on Android).
 * Setting 44 ensures compliance across both platforms.
 */
export const MIN_TOUCH_TARGET = 44;

export const minTouchTargetStyle = {
  minWidth: MIN_TOUCH_TARGET,
  minHeight: MIN_TOUCH_TARGET,
  justifyContent: 'center' as const,
  alignItems: 'center' as const,
};

export interface AccessibleElementOptions {
  label: string;
  hint?: string;
  role?: AccessibilityRole;
  state?: AccessibilityState;
  value?: AccessibilityValue;
}

/**
 * Helper to construct native React Native accessibility properties
 * following the standard product semantics:
 * label -> hint -> role/state -> action
 */
export function makeAccessibleProps(options: AccessibleElementOptions) {
  const {label, hint, role, state, value} = options;

  return {
    accessible: true,
    accessibilityLabel: label,
    accessibilityHint: hint,
    accessibilityRole: role,
    accessibilityState: state,
    accessibilityValue: value,
  };
}

/**
 * Standard scalable text configuration props.
 * Ensures font scaling is enabled while setting a reasonable ceiling (2.0x)
 * to prevent layout clipping while maintaining readability.
 */
export const scalableTextProps = {
  allowFontScaling: true,
  maxFontSizeMultiplier: 2.0,
} as const;
