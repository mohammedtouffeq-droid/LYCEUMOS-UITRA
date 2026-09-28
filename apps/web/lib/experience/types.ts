/**
 * Lyceum — Universal Learning OS
 * Experience Architecture Types
 * Phase 1 / Task 1.5
 */

import type {ReactNode} from 'react';

export type ExperienceMode = 'default' | 'minimal' | 'focused' | 'immersive';

export type BadgeIntent =
  | 'neutral'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'future'
  | 'ai';

export type CardVariant = 'elevated' | 'surface' | 'glass' | 'interactive';

export type GridColumns = 1 | 2 | 3 | 4 | 'auto' | 'wide-first';

export interface CardAction {
  label: string;
  href?: string;
  onClick?: () => void;
  icon?: string;
}

export interface MetricItem {
  label: string;
  value: string | number;
  note?: string;
  trend?: {
    direction: 'up' | 'down' | 'neutral';
    text: string;
  };
}
