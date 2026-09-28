'use client';

import {useEffect} from 'react';
import {useShell} from './useShell';
import {FocusTrap} from '../accessibility';

export function OverlayLayer() {
  const {overlayContent, closeOverlay} = useShell();

  useEffect(() => {
    if (!overlayContent) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeOverlay();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [overlayContent, closeOverlay]);

  if (!overlayContent) {
    return null;
  }

  return (
    <div className="overlay-layer" role="presentation">
      <div
        className="overlay-backdrop"
        onClick={closeOverlay}
        aria-hidden="true"
      />
      <FocusTrap active={true} onEscape={closeOverlay}>
        <div
          className="overlay-dialog"
          role="dialog"
          aria-modal="true"
        >
          {overlayContent}
        </div>
      </FocusTrap>
    </div>
  );
}
