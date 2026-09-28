'use client';

import {useShellContext, type LayoutMode, type ShellContextValue} from './ShellContext';

export interface UseShellReturn extends ShellContextValue {
  toggleSidebar: () => void;
  toggleReadingMode: () => void;
  isMinimal: boolean;
  isImmersive: boolean;
  isFocused: boolean;
  isDefault: boolean;
}

export function useShell(): UseShellReturn {
  const context = useShellContext();

  const toggleSidebar = () => context.setSidebarOpen(open => !open);
  const toggleReadingMode = () => context.setReadingMode(mode => !mode);

  return {
    ...context,
    toggleSidebar,
    toggleReadingMode,
    isMinimal: context.layoutMode === 'minimal',
    isImmersive: context.layoutMode === 'immersive',
    isFocused: context.layoutMode === 'focused',
    isDefault: context.layoutMode === 'default',
  };
}

export type {LayoutMode};
