/**
 * Lyceum — Universal Learning OS
 * useMobileAIAccessibility Hook (React Native)
 * Phase 1 / Task 1.2
 *
 * Aligned with Web AI accessibility semantics:
 * - Does not announce streaming tokens
 * - Announces start, completion, and error states
 */

import {useState, useCallback} from 'react';
import {AccessibilityInfo} from 'react-native';

export type MobileAIStatus = 'idle' | 'generating' | 'complete' | 'error';

export interface UseMobileAIOptions {
  serviceName?: string;
  announceOnStart?: boolean;
  announceOnComplete?: boolean;
}

export function useMobileAIAccessibility(options: UseMobileAIOptions = {}) {
  const {
    serviceName = 'AI Tutor',
    announceOnStart = true,
    announceOnComplete = true,
  } = options;

  const [status, setStatus] = useState<MobileAIStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const startGenerating = useCallback((customStartMsg?: string) => {
    setStatus('generating');
    setErrorMessage(null);
    if (announceOnStart) {
      AccessibilityInfo.announceForAccessibility(
        customStartMsg || `${serviceName} is formulating a response.`
      );
    }
  }, [serviceName, announceOnStart]);

  const completeGeneration = useCallback((summary?: string) => {
    setStatus('complete');
    if (announceOnComplete) {
      const msg = summary
        ? `${serviceName} response complete: ${summary}`
        : `${serviceName} response is ready.`;
      AccessibilityInfo.announceForAccessibility(msg);
    }
  }, [serviceName, announceOnComplete]);

  const setError = useCallback((error: string) => {
    setStatus('error');
    setErrorMessage(error);
    AccessibilityInfo.announceForAccessibility(
      `${serviceName} encountered an error: ${error}`
    );
  }, [serviceName]);

  const reset = useCallback(() => {
    setStatus('idle');
    setErrorMessage(null);
  }, []);

  return {
    status,
    isGenerating: status === 'generating',
    isComplete: status === 'complete',
    isError: status === 'error',
    errorMessage,
    startGenerating,
    completeGeneration,
    setError,
    reset,
    aiAccessibilityProps: {
      accessible: true,
      accessibilityLabel: `${serviceName} response`,
      accessibilityState: {busy: status === 'generating'},
    },
  };
}

export default useMobileAIAccessibility;
