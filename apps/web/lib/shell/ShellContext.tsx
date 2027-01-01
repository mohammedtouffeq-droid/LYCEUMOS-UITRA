'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from 'react';
import {usePathname} from 'next/navigation';

export type LayoutMode = 'default' | 'minimal' | 'immersive' | 'focused';

type NavigationMode = 'wide' | 'rail' | 'hidden';
export interface ShellContextValue {
  navigation: NavigationMode;
  chooseNavigation: (mode: NavigationMode) => void;
  layoutMode: LayoutMode;
  setLayoutMode: Dispatch<SetStateAction<LayoutMode>>;
  sidebarOpen: boolean;
  setSidebarOpen: Dispatch<SetStateAction<boolean>>;
  readingMode: boolean;
  setReadingMode: Dispatch<SetStateAction<boolean>>;
  secondaryContent: ReactNode | null;
  setSecondaryContent: Dispatch<SetStateAction<ReactNode | null>>;
  overlayContent: ReactNode | null;
  openOverlay: (content: ReactNode) => void;
  closeOverlay: () => void;
}

const ShellContext = createContext<ShellContextValue | undefined>(undefined);

function getInitialLayoutMode(pathname: string | null): LayoutMode {
  if (!pathname) return 'default';
  if (pathname === '/login' || pathname.startsWith('/login/')) {
    return 'minimal';
  }
  return 'default';
}

export interface ShellProviderProps {
  children: ReactNode;
  initialMode?: LayoutMode;
}

export function ShellProvider({children, initialMode}: ShellProviderProps) {
  const pathname = usePathname();
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(() => initialMode ?? getInitialLayoutMode(pathname));
  const [navigation, setNavigation] = useState<NavigationMode>('wide');
  useEffect(() => {
    try {
      const stored = localStorage.getItem('lyceum_navigation');
      if (stored === 'rail' || stored === 'hidden') setNavigation(stored);
    } catch {}
  }, []);
  function chooseNavigation(mode:NavigationMode) {
    setNavigation(mode);
    try { localStorage.setItem('lyceum_navigation',mode); } catch {}
  }
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [readingMode, setReadingMode] = useState<boolean>(false);
  const [secondaryContent, setSecondaryContent] = useState<ReactNode | null>(null);
  const [overlayContent, setOverlayContent] = useState<ReactNode | null>(null);

  // Sync default layout mode with route changes unless overridden
  useEffect(() => {
    if (!initialMode) {
      setLayoutMode(getInitialLayoutMode(pathname));
    }
    setSidebarOpen(false);
  }, [pathname, initialMode]);

  const openOverlay = (content: ReactNode) => setOverlayContent(content);
  const closeOverlay = () => setOverlayContent(null);

  return (
    <ShellContext.Provider
      value={{
        navigation, chooseNavigation,
        layoutMode,
        setLayoutMode,
        sidebarOpen,
        setSidebarOpen,
        readingMode,
        setReadingMode,
        secondaryContent,
        setSecondaryContent,
        overlayContent,
        openOverlay,
        closeOverlay,
      }}
    >
      {children}
    </ShellContext.Provider>
  );
}

export function useShellContext(): ShellContextValue {
  const context = useContext(ShellContext);
  if (!context) {
    throw new Error('useShellContext must be used within a <ShellProvider>');
  }
  return context;
}
