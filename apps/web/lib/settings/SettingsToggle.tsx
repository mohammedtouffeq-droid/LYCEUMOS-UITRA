'use client';

export interface SettingsToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
  id?: string;
}

export function SettingsToggle({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
  id,
}: SettingsToggleProps) {
  return (
    <label className="switch" style={{opacity: disabled ? 0.6 : 1}}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={e => onChange(e.target.checked)}
        aria-label={ariaLabel}
      />
      <i aria-hidden="true" />
    </label>
  );
}
