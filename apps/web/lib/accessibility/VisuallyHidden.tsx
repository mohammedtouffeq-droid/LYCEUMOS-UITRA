'use client';

import React, {forwardRef, type ElementType, type ComponentPropsWithoutRef} from 'react';

export type VisuallyHiddenProps<T extends ElementType = 'span'> = {
  as?: T;
  isFocusable?: boolean;
  children?: React.ReactNode;
} & ComponentPropsWithoutRef<T>;

/**
 * Standard CSS rules to visually hide content while keeping it accessible to screen readers.
 * Based on the established HTML5 Boilerplate / WCAG clipping pattern.
 */
export const visuallyHiddenStyle: React.CSSProperties = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

export const focusableHiddenStyle: React.CSSProperties = {
  ...visuallyHiddenStyle,
  // When focused, restore normal layout properties
};

/**
 * VisuallyHidden component renders text or markup that is accessible
 * exclusively to screen readers and assistive technologies.
 */
export const VisuallyHidden = forwardRef(function VisuallyHidden<T extends ElementType = 'span'>(
  {as, isFocusable = false, style, className = '', children, ...rest}: VisuallyHiddenProps<T>,
  ref: React.Ref<any>
) {
  const Component = as || 'span';

  const combinedStyle: React.CSSProperties = isFocusable
    ? style || {}
    : {...visuallyHiddenStyle, ...(style || {})};

  const combinedClass = [
    isFocusable ? 'sr-only-focusable' : 'sr-only',
    className,
  ].filter(Boolean).join(' ');

  return (
    <Component
      ref={ref}
      className={combinedClass}
      style={combinedStyle}
      {...rest}
    >
      {children}
    </Component>
  );
});

export default VisuallyHidden;
