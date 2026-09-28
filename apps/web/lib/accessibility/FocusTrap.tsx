'use client';

import React, {useEffect, useRef, forwardRef, type RefObject, type ReactNode, type ElementType} from 'react';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface UseFocusTrapOptions {
  active?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  returnFocusRef?: RefObject<HTMLElement | null>;
  onEscape?: () => void;
}

/**
 * Hook to trap keyboard focus within a container element.
 * Restores focus to the triggering element upon deactivation.
 */
export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  options: UseFocusTrapOptions = {}
) {
  const {active = true, initialFocusRef, returnFocusRef, onEscape} = options;
  const previousActiveElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!active) return;

    if (typeof document !== 'undefined') {
      previousActiveElementRef.current = document.activeElement as HTMLElement | null;
    }

    // Set initial focus
    const timer = setTimeout(() => {
      if (initialFocusRef?.current) {
        initialFocusRef.current.focus();
      } else if (containerRef.current) {
        const focusable = containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
        const firstFocusable = Array.from(focusable).find(
          el => el.offsetParent !== null || el.getClientRects().length > 0
        );
        if (firstFocusable) {
          firstFocusable.focus();
        } else {
          containerRef.current.setAttribute('tabindex', '-1');
          containerRef.current.focus();
        }
      }
    }, 16);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && onEscape) {
        event.preventDefault();
        onEscape();
        return;
      }

      if (event.key !== 'Tab' || !containerRef.current) return;

      const focusable = Array.from(
        containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter(el => el.offsetParent !== null || el.getClientRects().length > 0);

      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey) {
        if (document.activeElement === first || document.activeElement === containerRef.current) {
          event.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);

      // Restore focus
      const returnTarget = returnFocusRef?.current || previousActiveElementRef.current;
      if (returnTarget && typeof returnTarget.focus === 'function') {
        returnTarget.focus();
      }
    };
  }, [active, containerRef, initialFocusRef, returnFocusRef, onEscape]);
}

export interface FocusTrapProps extends UseFocusTrapOptions {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  role?: string;
  'aria-modal'?: boolean | 'true' | 'false';
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
}

/**
 * FocusTrap component: wraps modal/dialog content and restricts Tab navigation within bounds.
 */
export const FocusTrap = forwardRef<HTMLElement, FocusTrapProps>(function FocusTrap(
  {
    children,
    as: Component = 'div',
    active = true,
    initialFocusRef,
    returnFocusRef,
    onEscape,
    className = '',
    role = 'dialog',
    'aria-modal': ariaModal = true,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  forwardedRef
) {
  const localRef = useRef<HTMLElement | null>(null);

  useFocusTrap(localRef, {
    active,
    initialFocusRef,
    returnFocusRef,
    onEscape,
  });

  return (
    <Component
      ref={(node: HTMLElement | null) => {
        localRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      }}
      className={className}
      role={role}
      aria-modal={ariaModal}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      {...rest}
    >
      {children}
    </Component>
  );
});

export default FocusTrap;
