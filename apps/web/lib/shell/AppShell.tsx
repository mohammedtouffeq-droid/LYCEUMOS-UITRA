'use client';

import {type ReactNode} from 'react';
import {ShellProvider, useShellContext, type LayoutMode} from './ShellContext';
import {useShell} from './useShell';
import {AppSidebar} from './AppSidebar';
import {AppHeader} from './AppHeader';
import {MainContent} from './MainContent';
import {ContentContainer, type ContainerSize} from './ContentContainer';
import {MobileBottomNav} from './MobileBottomNav';
import {OverlayLayer} from './OverlayLayer';
import {SkipToContent} from '../accessibility';
import SpaceBackground from '../../components/SpaceBackground';

export interface AppShellProps {
  children: ReactNode;
  mode?: LayoutMode;
  title?: string;
  eyebrow?: string;
  statusText?: string;
  headerActions?: ReactNode;
  noticeMessage?: string;
  usageBanner?: ReactNode;
  containerSize?: ContainerSize;
  hideSidebar?: boolean;
  hideHeader?: boolean;
  hideBottomNav?: boolean;
  hideBackground?: boolean;
  sidebarSlot?: ReactNode;
  headerSlot?: ReactNode;
  bottomNavSlot?: ReactNode;
  className?: string;
}

function AppShellInner({
  children,
  title,
  eyebrow,
  statusText,
  headerActions,
  noticeMessage,
  usageBanner,
  containerSize = 'default',
  hideSidebar = false,
  hideHeader = false,
  hideBottomNav = false,
  hideBackground = false,
  sidebarSlot,
  headerSlot,
  bottomNavSlot,
  className = '',
}: Omit<AppShellProps, 'mode'>) {
  const {readingMode, layoutMode} = useShell();

  const shellClasses = [
    'app-shell',
    readingMode ? 'reading-mode' : '',
    layoutMode === 'minimal' ? 'minimal-mode' : '',
    layoutMode === 'immersive' ? 'immersive-mode' : '',
    layoutMode === 'focused' ? 'focused-mode' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={shellClasses}>
      <SkipToContent />
      {!hideBackground && <SpaceBackground />}

      {!hideSidebar && layoutMode !== 'minimal' && (sidebarSlot ?? <AppSidebar />)}

      <MainContent
        headerSlot={
          !hideHeader &&
          (headerSlot ?? (
            <AppHeader
              title={title}
              eyebrow={eyebrow}
              statusText={statusText}
              actions={headerActions}
              hideSidebarToggle={hideSidebar || layoutMode === 'minimal'}
            />
          ))
        }
        noticeMessage={noticeMessage}
        usageBanner={usageBanner}
      >
        <ContentContainer size={containerSize}>
          {children}
        </ContentContainer>
      </MainContent>

      {!hideBottomNav && (bottomNavSlot ?? <MobileBottomNav />)}
      <OverlayLayer />
    </div>
  );
}

export function AppShell(props: AppShellProps) {
  // If already inside a ShellProvider, render the inner shell directly
  try {
    useShellContext();
    return <AppShellInner {...props} />;
  } catch {
    // Otherwise wrap in ShellProvider
    return (
      <ShellProvider initialMode={props.mode}>
        <AppShellInner {...props} />
      </ShellProvider>
    );
  }
}
