'use client';

import React, {createContext, useContext, useState, useCallback, useRef, type ReactNode} from 'react';
import {visuallyHiddenStyle} from './VisuallyHidden';

export type AnnouncePriority = 'polite' | 'assertive';

export interface LiveRegionContextValue {
  announce: (message: string, priority?: AnnouncePriority) => void;
  clear: () => void;
}

export const LiveRegionContext = createContext<LiveRegionContextValue>({
  announce: () => {},
  clear: () => {},
});

/**
 * LiveRegionProvider manages an off-screen ARIA live region that safely announces
 * dynamic status updates, navigation events, and error alerts to screen readers.
 */
export function LiveRegionProvider({children}: {children: ReactNode}) {
  const [politeMessage, setPoliteMessage] = useState('');
  const [assertiveMessage, setAssertiveMessage] = useState('');

  const politeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const assertiveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    setPoliteMessage('');
    setAssertiveMessage('');
    if (politeTimeoutRef.current) clearTimeout(politeTimeoutRef.current);
    if (assertiveTimeoutRef.current) clearTimeout(assertiveTimeoutRef.current);
  }, []);

  const announce = useCallback((message: string, priority: AnnouncePriority = 'polite') => {
    if (!message) return;

    if (priority === 'assertive') {
      if (assertiveTimeoutRef.current) clearTimeout(assertiveTimeoutRef.current);
      // Briefly clear to force screen readers to detect re-announcements of the same text
      setAssertiveMessage('');
      requestAnimationFrame(() => {
        setAssertiveMessage(message);
        assertiveTimeoutRef.current = setTimeout(() => {
          setAssertiveMessage('');
        }, 5000);
      });
    } else {
      if (politeTimeoutRef.current) clearTimeout(politeTimeoutRef.current);
      setPoliteMessage('');
      requestAnimationFrame(() => {
        setPoliteMessage(message);
        politeTimeoutRef.current = setTimeout(() => {
          setPoliteMessage('');
        }, 5000);
      });
    }
  }, []);

  return (
    <LiveRegionContext.Provider value={{announce, clear}}>
      {children}
      {/* Off-screen live regions */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        aria-relevant="additions text"
        style={visuallyHiddenStyle}
      >
        {politeMessage}
      </div>
      <div
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        aria-relevant="additions text"
        style={visuallyHiddenStyle}
      >
        {assertiveMessage}
      </div>
    </LiveRegionContext.Provider>
  );
}

/**
 * Hook to dispatch screen reader announcements.
 */
export function useAnnounce() {
  const context = useContext(LiveRegionContext);
  if (!context) {
    throw new Error('useAnnounce must be used within a LiveRegionProvider');
  }
  return context;
}

export default LiveRegionProvider;
