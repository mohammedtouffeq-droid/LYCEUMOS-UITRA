'use client';

import type {SaveState} from './types';

export interface SettingsSaveStateProps {
  status: SaveState;
  message?: string;
  onDismiss?: () => void;
}

export function SettingsSaveState({
  status,
  message,
  onDismiss,
}: SettingsSaveStateProps) {
  if (status === 'idle' && !message) {
    return null;
  }

  const isError = status === 'error';
  const isSaving = status === 'saving';

  return (
    <div
      className={isError ? 'resource state-error' : 'resource notice'}
      role="status"
      aria-live="polite"
      style={{marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}
    >
      <div>
        {isSaving ? (
          <span>Saving settings...</span>
        ) : (
          <span>{message || (isError ? 'An error occurred while saving.' : 'Settings saved.')}</span>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          className="btn btn-ghost compact"
          onClick={onDismiss}
          aria-label="Dismiss status notification"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
