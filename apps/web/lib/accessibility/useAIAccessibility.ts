'use client';

import {useState, useCallback, useRef} from 'react';
import {useAnnounce} from './LiveRegion';

export type AIStreamingStatus = 'idle' | 'generating' | 'complete' | 'error';

export interface UseAIAccessibilityOptions {
  serviceName?: string;
  announceOnStart?: boolean;
  announceOnComplete?: boolean;
}

/**
 * useAIAccessibility: Accessibility management hook for AI Tutor, AI Brain,
 * and streaming text experiences.
 *
 * Guarantees:
 * - Does NOT announce individual streaming tokens to avoid overloading screen readers.
 * - Announces start of generation and final completion or error.
 * - Exposes aria-busy and region roles cleanly.
 */
export function useAIAccessibility(options: UseAIAccessibilityOptions = {}) {
  const {
    serviceName = 'AI Tutor',
    announceOnStart = true,
    announceOnComplete = true,
  } = options;

  const {announce} = useAnnounce();
  const [status, setStatus] = useState<AIStreamingStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const startGenerating = useCallback((customStartMessage?: string) => {
    setStatus('generating');
    setErrorMessage(null);
    if (announceOnStart) {
      announce(customStartMessage || `${serviceName} is formulating a response…`, 'polite');
    }
  }, [announce, serviceName, announceOnStart]);

  const completeGeneration = useCallback((finalSummary?: string) => {
    setStatus('complete');
    if (announceOnComplete) {
      const completionText = finalSummary
        ? `${serviceName} response complete: ${finalSummary}`
        : `${serviceName} response is ready.`;
      announce(completionText, 'polite');
    }
  }, [announce, serviceName, announceOnComplete]);

  const setError = useCallback((error: string) => {
    setStatus('error');
    setErrorMessage(error);
    announce(`${serviceName} encountered an issue: ${error}`, 'assertive');
  }, [announce, serviceName]);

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
    aiContainerProps: {
      role: 'region',
      'aria-label': `${serviceName} conversation`,
      'aria-busy': status === 'generating',
    },
    aiLiveRegionProps: {
      'aria-live': 'polite' as const,
      'aria-atomic': false,
    },
  };
}

export default useAIAccessibility;
