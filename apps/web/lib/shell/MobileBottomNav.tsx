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
  {href: '/', label: 'Home', icon: 'home'},
  {href: '/doubt-world', label: 'Doubts RP', icon: 'award'},
  {href: '/video-lectures', label: 'EduTube', icon: 'video'},
  {href: '/study-rooms', label: 'Rooms', icon: 'users'},
  {href: '/profile', label: 'Profile', icon: 'user'},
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
        const displayLabel = item.label || (item.labelKey ? t(item.labelKey) : '');
        return (
          <Link
            key={item.href}
            href={item.href}
            className={active ? 'active' : ''}
            aria-current={active ? 'page' : undefined}
          >
            <Icon name={item.icon} size={18} />
            <small>{displayLabel}</small>
          </Link>
        );
      })}
    </nav>
  );
}
