/**
 * Static Verification Script for Phase 1 / Task 1.5
 * Lyceum Global Experience + Cosmic Design Architecture
 */

import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
console.log('Running Phase 1 / Task 1.5 Global Experience Architecture Verification...');
console.log(`Root: ${projectRoot}`);

let errors = 0;

function checkFileExists(relPath) {
  const full = path.join(projectRoot, relPath);
  if (!fs.existsSync(full)) {
    console.error(`[FAIL] File missing: ${relPath}`);
    errors++;
    return false;
  }
  const stat = fs.statSync(full);
  if (stat.size === 0) {
    console.error(`[FAIL] File empty: ${relPath}`);
    errors++;
    return false;
  }
  console.log(`[PASS] Exists (${stat.size} bytes): ${relPath}`);
  return true;
}

function checkContentIncludes(relPath, requiredSnippets) {
  const full = path.join(projectRoot, relPath);
  if (!fs.existsSync(full)) return;
  const content = fs.readFileSync(full, 'utf8');
  for (const snippet of requiredSnippets) {
    if (!content.includes(snippet)) {
      console.error(`[FAIL] Required snippet missing in ${relPath}: "${snippet}"`);
      errors++;
    } else {
      console.log(`[PASS] Verified content in ${relPath}: "${snippet.slice(0, 45)}..."`);
    }
  }
}

console.log('\n--- 1. Checking Created Web Space Media Files ---');
const webMediaFiles = [
  'apps/web/lib/media/types.ts',
  'apps/web/lib/media/registry.ts',
  'apps/web/lib/media/useSpaceMedia.ts',
  'apps/web/lib/media/SpaceVideoHero.tsx',
  'apps/web/lib/media/index.ts',
];
webMediaFiles.forEach(checkFileExists);

console.log('\n--- 2. Checking Created Mobile Space Media Files ---');
const mobileMediaFiles = [
  'apps/mobile/src/media/types.ts',
  'apps/mobile/src/media/registry.ts',
  'apps/mobile/src/media/index.ts',
];
mobileMediaFiles.forEach(checkFileExists);

console.log('\n--- 3. Checking Product Navigation Architecture ---');
const navFiles = [
  'apps/web/lib/navigation/productAreas.ts',
  'apps/web/lib/navigation/index.ts',
  'apps/mobile/src/navigation/productAreas.ts',
  'apps/mobile/src/navigation/index.ts',
];
navFiles.forEach(checkFileExists);

console.log('\n--- 4. Checking Web Experience Primitives ---');
const webExpFiles = [
  'apps/web/lib/experience/types.ts',
  'apps/web/lib/experience/ReadabilityOverlay.tsx',
  'apps/web/lib/experience/CosmicBackdrop.tsx',
  'apps/web/lib/experience/StatusBadge.tsx',
  'apps/web/lib/experience/PageIntro.tsx',
  'apps/web/lib/experience/SectionHeader.tsx',
  'apps/web/lib/experience/MetricCard.tsx',
  'apps/web/lib/experience/LearningCard.tsx',
  'apps/web/lib/experience/MissionCard.tsx',
  'apps/web/lib/experience/JourneyCard.tsx',
  'apps/web/lib/experience/ResponsiveGrid.tsx',
  'apps/web/lib/experience/ContentRail.tsx',
  'apps/web/lib/experience/ExperienceStates.tsx',
  'apps/web/lib/experience/index.ts',
];
webExpFiles.forEach(checkFileExists);

console.log('\n--- 5. Checking Mobile Experience Primitives ---');
const mobileExpFiles = [
  'apps/mobile/src/experience/types.ts',
  'apps/mobile/src/experience/MobileStatusBadge.tsx',
  'apps/mobile/src/experience/MobileCosmicBackdrop.tsx',
  'apps/mobile/src/experience/MobilePageIntro.tsx',
  'apps/mobile/src/experience/MobileSectionHeader.tsx',
  'apps/mobile/src/experience/MobileMetricCard.tsx',
  'apps/mobile/src/experience/MobileLearningCard.tsx',
  'apps/mobile/src/experience/MobileExperienceStates.tsx',
  'apps/mobile/src/experience/index.ts',
];
mobileExpFiles.forEach(checkFileExists);

console.log('\n--- 6. Checking Architecture Documentation ---');
checkFileExists('docs/LYCEUM_GLOBAL_EXPERIENCE_ARCHITECTURE.md');

console.log('\n--- 7. Checking Media Strategy & Public Domain Licensing ---');
checkContentIncludes('apps/web/lib/media/registry.ts', [
  "'public-domain-nasa'",
  'fallbackGradient',
  'NASA PIA18033',
  'NASA AS08-14-2383',
]);
checkContentIncludes('apps/web/lib/media/useSpaceMedia.ts', [
  'prefersReducedMotion',
  'bandwidthMode',
  'saveData',
]);

console.log('\n--- 8. Checking Product Area Navigation Model ---');
checkContentIncludes('apps/web/lib/navigation/productAreas.ts', [
  "'home'",
  "'learn'",
  "'curriculum'",
  "'practice'",
  "'explore'",
  "'projects'",
  "'progress'",
  "'tutor'",
  "'community'",
  "'account'",
  "'settings'",
  'cosmicMetaphor',
]);

console.log('\n--- 9. Checking Experience Primitives & Accessible States ---');
checkContentIncludes('apps/web/lib/experience/ExperienceStates.tsx', [
  'LoadingState',
  'EmptyState',
  'ErrorState',
  'OfflineState',
  'LockedState',
  'FutureState',
  'AIThinkingState',
  'AIStreamingState',
  'AIErrorState',
  'ContentUnavailableState',
  'role="status"',
  'role="alert"',
]);

console.log('\n--- 10. Checking Mobile Parity & Touch Targets ---');
checkContentIncludes('apps/mobile/src/experience/MobileLearningCard.tsx', [
  'minHeight: 44',
  'allowFontScaling={true}',
  'accessibilityRole="button"',
]);

console.log('\n--- 11. Checking Documentation Requirements ---');
checkContentIncludes('docs/LYCEUM_GLOBAL_EXPERIENCE_ARCHITECTURE.md', [
  'UNIVERSE',
  'LEARNING',
  'EXPLORATION',
  'INTELLIGENCE',
  'Real Space Media Strategy',
  'Public Domain & Attribution Compliance',
  'Experience Modes',
  'EXPLICITLY NOT EXECUTED',
]);

console.log('\n==============================================');
if (errors === 0) {
  console.log('ALL GLOBAL EXPERIENCE ARCHITECTURE VERIFICATION CHECKS PASSED (0 ERRORS)');
  console.log('==============================================');
  process.exit(0);
} else {
  console.error(`VERIFICATION FAILED WITH ${errors} ERROR(S)`);
  console.log('==============================================');
  process.exit(1);
}
