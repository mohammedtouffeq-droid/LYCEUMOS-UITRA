'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useI18n, type MessageKey} from '../../i18n';
import Icon, {type IconName} from '../../components/Icons';
import {useShell} from './useShell';
import {routeIsActive} from './AppSidebar';

export interface MobileNavItem {
  href: string;
  labelKey?: MessageKey;
  label?: string;
  icon: IconName;
}

export const DEFAULT_MOBILE_NAV_ITEMS: MobileNavItem[] = [
  {href: '/', labelKey: 'nav.home', label: 'Home', icon: 'home'},
  {href: '/tutor', label: 'AI Tutor', icon: 'sparkles'},
  {href: '/codex', label: 'Codex', icon: 'code'},
  {href: '/video-lectures', label: 'Lectures', icon: 'video'},
  {href: '/account', labelKey: 'nav.profile', label: 'Profile', icon: 'user'},
];

export interface MobileBottomNavProps {
  items?: MobileNavItem[];
}

export function MobileBottomNav({items = DEFAULT_MOBILE_NAV_ITEMS}: MobileBottomNavProps) {
  const path = usePathname();
  const {t} = useI18n();
  const {isMinimal, isImmersive} = useShell();

  if (isMinimal || isImmersive) {
    return null;
  }

  return (
    <nav className="mobile-nav" aria-label={t('accessibility.primaryNavigation')}>
      {items.map(item => {
        const active = routeIsActive(path, item.href);
        const displayLabel = item.labelKey ? t(item.labelKey) : item.label;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={active ? 'active' : ''}
            aria-current={active ? 'page' : undefined}
          >
            <Icon name={item.icon} size={20} />
            <small>{displayLabel}</small>
          </Link>
        );
      })}
    </nav>
  );
}
