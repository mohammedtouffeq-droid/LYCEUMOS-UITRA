'use client';

export interface SettingsSearchProps {
  query: string;
  onQueryChange: (query: string) => void;
  placeholder?: string;
}

export function SettingsSearch({
  query,
  onQueryChange,
  placeholder = 'Search settings (e.g. theme, 2FA, language, AI, notifications)...',
}: SettingsSearchProps) {
  return (
    <div className="searchbar" style={{width: '100%'}}>
      <input
        type="search"
        className="input"
        value={query}
        onChange={e => onQueryChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search settings and preferences"
      />
      {query && (
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => onQueryChange('')}
          aria-label="Clear settings search"
        >
          Clear
        </button>
      )}
    </div>
  );
}
