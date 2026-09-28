'use client';

import {type ReactNode, type ElementType} from 'react';

export type ContainerSize = 'default' | 'narrow' | 'wide' | 'full';

export interface ContentContainerProps {
  children: ReactNode;
  size?: ContainerSize;
  className?: string;
  pad?: boolean;
  as?: ElementType;
}

export function ContentContainer({
  children,
  size = 'default',
  className = '',
  pad = false,
  as: Component = 'div',
}: ContentContainerProps) {
  const sizeClass =
    size === 'narrow'
      ? 'content-container--narrow'
      : size === 'wide'
      ? 'content-container--wide'
      : size === 'full'
      ? 'content-container--full'
      : 'content-container--default';

  const padClass = pad ? 'page-pad' : '';
  const classes = ['page-content', 'content-container', sizeClass, padClass, className]
    .filter(Boolean)
    .join(' ');

  return <Component className={classes}>{children}</Component>;
}
