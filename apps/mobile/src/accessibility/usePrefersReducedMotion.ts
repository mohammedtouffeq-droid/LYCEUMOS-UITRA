/**
 * Lyceum — Universal Learning OS
 * usePrefersReducedMotion Hook (React Native)
 * Phase 1 / Task 1.2
 */

import {useEffect, useState} from 'react';
import {AccessibilityInfo} from 'react-native';

/**
 * Hook to detect whether the user has enabled Reduced Motion in device OS settings.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      enabled => {
        if (mounted) setReduceMotion(enabled);
      }
    );

    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);

  return reduceMotion;
}

export default usePrefersReducedMotion;
