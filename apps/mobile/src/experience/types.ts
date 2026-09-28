/**
 * Lyceum — Universal Learning OS
 * Mobile Experience Architecture Types
 * Phase 1 / Task 1.5
 */

import type {ReactNode} from 'react';

export type MobileBadgeIntent =
  | 'neutral'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'future'
  | 'ai';

export interface MobileMetricItem {
  label: string;
  value: string | number;
  note?: string;
}
