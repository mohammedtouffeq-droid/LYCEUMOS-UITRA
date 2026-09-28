'use client';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SettingsSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  disabled?: boolean;
  ariaLabel?: string;
  id?: string;
}

export function SettingsSelect({
  value,
  onChange,
  options,
  disabled = false,
  ariaLabel,
  id,
}: SettingsSelectProps) {
  return (
    <select
      id={id}
      className="select setting-select"
      value={value}
      disabled={disabled}
      onChange={e => onChange(e.target.value)}
      aria-label={ariaLabel}
    >
      {options.map(opt => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}
