'use client';

import {type ReactNode, type ElementType} from 'react';
import {useShell} from './useShell';

export interface MainContentProps {
  children: ReactNode;
  headerSlot?: ReactNode;
  noticeMessage?: string;
  usageBanner?: ReactNode;
  className?: string;
  as?: ElementType;
  pageOwnsLandmark?: boolean;
}

export function MainContent({
  children,
  headerSlot,
  noticeMessage,
  usageBanner,
  className,
  as,
  pageOwnsLandmark = false,
}: MainContentProps) {
  const {layoutMode, secondaryContent} = useShell();

  // In minimal mode (such as auth pages with their own <main>), default to <div> to prevent duplicate <main> landmarks
  const Component: ElementType = as ?? (pageOwnsLandmark || layoutMode === 'minimal' ? 'div' : 'main');

  const modeClass =
    layoutMode === 'minimal'
      ? 'main main--minimal'
      : layoutMode === 'immersive'
      ? 'main main--immersive'
      : layoutMode === 'focused'
      ? 'main main--focused'
      : 'main';

  const combinedClass = className ? `${modeClass} ${className}` : modeClass;

  return (
    <Component className={combinedClass} id={pageOwnsLandmark ? undefined : 'main-content'} tabIndex={pageOwnsLandmark ? undefined : -1}>
      {headerSlot}

      {noticeMessage && (
        <div className="resource notice" role="status">
          {noticeMessage}
        </div>
      )}

      {usageBanner}

      {secondaryContent ? (
        <div className="layout-split">
          <div className="layout-split-primary">{children}</div>
          <aside className="layout-split-secondary" aria-label="Contextual panel">
            {secondaryContent}
          </aside>
        </div>
      ) : (
        children
      )}
    </Component>
  );
}
