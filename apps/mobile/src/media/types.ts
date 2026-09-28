/**
 * Lyceum — Universal Learning OS
 * Mobile Space Media Types
 * Phase 1 / Task 1.5
 */

export interface MobileMediaCredit {
  organization: string;
  missionOrTelescope: string;
  sourceIdentifier: string;
  license: string;
}

export interface MobileSpaceMediaAsset {
  id: string;
  title: string;
  subtitle: string;
  uri?: string;
  fallbackColors: [string, string];
  credit: MobileMediaCredit;
  astronomicalSubject: string;
}
