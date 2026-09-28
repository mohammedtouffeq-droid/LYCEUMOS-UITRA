'use client';
import {useI18n, SUPPORTED_LOCALES} from '../i18n';

type Props = {className?: string; showLanguageName?: boolean};

export default function LanguageSwitcher({className = 'select compact', showLanguageName = false}: Props) {
  const {locale, setLocale} = useI18n();
  return (
    <label className="sr-only">Language
      <select
        className={className}
        value={locale}
        aria-label="Language"
        onChange={event => setLocale(event.target.value as typeof locale)}
      >
        {SUPPORTED_LOCALES.map(item => <option key={item.id} value={item.id}>{showLanguageName ? `Language · ${item.label}` : item.label}</option>)}
      </select>
    </label>
  );
}
