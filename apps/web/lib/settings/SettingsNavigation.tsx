'use client';

import {SETTING_CATEGORIES} from './SettingsRegistry';
import type {SettingCategory} from './types';

export interface SettingsNavigationProps {
  activeCategory: SettingCategory;
  onSelectCategory: (category: SettingCategory) => void;
  categories?: typeof SETTING_CATEGORIES;
}

export function SettingsNavigation({
  activeCategory,
  onSelectCategory,
  categories = SETTING_CATEGORIES,
}: SettingsNavigationProps) {
  return (
    <nav className="settings-nav-list" aria-label="Settings Categories">
      {categories.map(cat => {
        const isActive = activeCategory === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            className={isActive ? 'settings-nav-item active' : 'settings-nav-item'}
            onClick={() => onSelectCategory(cat.id)}
            aria-current={isActive ? 'page' : undefined}
          >
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%'}}>
              <b>{cat.title}</b>
              {cat.isEnterprise && (
                <span className="badge" style={{fontSize: 9, padding: '2px 6px'}}>ENTERPRISE</span>
              )}
            </div>
            <small>{cat.description}</small>
          </button>
        );
      })}
    </nav>
  );
}
