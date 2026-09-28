'use client';

import React from 'react';
import {useI18n} from '../../i18n';

export interface SkipToContentProps {
  targetId?: string;
  className?: string;
  children?: React.ReactNode;
}

/**
 * SkipToContent link allows keyboard and screen reader users to bypass repetitive
 * header and navigation links and jump directly to the main content area.
 */
export function SkipToContent({
  targetId = 'main-content',
  className = 'skip-link',
  children,
}: SkipToContentProps) {
  const {t} = useI18n();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(targetId);
    if (target) {
      if (!target.hasAttribute('tabindex')) {
        target.setAttribute('tabindex', '-1');
      }
      target.focus();
    }
  };

  return (
    <a href={`#${targetId}`} className={className} onClick={handleClick}>
      {children || t('accessibility.skipToContent')}
    </a>
  );
}

export default SkipToContent;
