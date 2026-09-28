'use client';

import {useSettingsContext, type SettingsContextValue} from './SettingsContext';

export interface UseSettingsReturn extends SettingsContextValue {
  isSearching: boolean;
  hasSearchResults: boolean;
}

export function useSettings(): UseSettingsReturn {
  const context = useSettingsContext();

  return {
    ...context,
    isSearching: Boolean(context.searchQuery.trim()),
    hasSearchResults: context.searchResults.length > 0,
  };
}
