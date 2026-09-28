/**
 * Lyceum — Universal Learning OS
 * useMobileAnnounce Hook (React Native)
 * Phase 1 / Task 1.2
 */

import {useCallback, useEffect, useState} from 'react';
import {AccessibilityInfo} from 'react-native';

/**
 * Hook providing screen-reader announcement capabilities for iOS VoiceOver
 * and Android TalkBack.
 */
export function useMobileAnnounce() {
  const [isScreenReaderActive, setIsScreenReaderActive] = useState(false);

  useEffect(() => {
    let mounted = true;

    AccessibilityInfo.isScreenReaderEnabled()
      .then(enabled => {
        if (mounted) setIsScreenReaderActive(enabled);
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      enabled => {
        if (mounted) setIsScreenReaderActive(enabled);
      }
    );

    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);

  const announce = useCallback((message: string) => {
    if (!message) return;
    AccessibilityInfo.announceForAccessibility(message);
  }, []);

  return {
    announce,
    isScreenReaderActive,
  };
}

export default useMobileAnnounce;
