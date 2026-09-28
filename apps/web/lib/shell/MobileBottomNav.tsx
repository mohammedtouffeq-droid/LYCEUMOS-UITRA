'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useI18n, type MessageKey} from '../../i18n';
import Icon, {type IconName} from '../../components/Icons';
import {useShell} from './useShell';
import {routeIsActive} from './AppSidebar';

export interface MobileNavItem {
  href: string;
  labelKey: MessageKey;
  icon: IconName;
}

export const DEFAULT_MOBILE_NAV_ITEMS: MobileNavItem[] = [
  {href: '/', labelKey: 'nav.home', icon: 'home'},
  {href: '/learn', labelKey: 'nav.learn', icon: 'compass'},
  {href: '/social', labelKey: 'nav.connect', icon: 'users'},
  {href: '/search', labelKey: 'nav.search', icon: 'search'},
  {href: '/account', labelKey: 'nav.profile', icon: 'user'},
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
        return (
          <Link
            key={item.href}
            href={item.href}
            className={active ? 'active' : ''}
            aria-current={active ? 'page' : undefined}
          >
            <Icon name={item.icon} size={20} />
            <small>{t(item.labelKey)}</small>
          </Link>
        );
      })}
    </nav>
  );
}
