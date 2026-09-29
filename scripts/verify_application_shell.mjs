/**
 * Static Verification Script for Phase 1 / Task 1.3
 * Unified Application Shell + Layout Architecture
 */

import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
console.log('Running Phase 1 / Task 1.3 Unified Application Shell Static Verification...');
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

function checkCssBrackets(relPath) {
  const full = path.join(projectRoot, relPath);
  if (!fs.existsSync(full)) return;
  const content = fs.readFileSync(full, 'utf8');
  let openBraces = 0;
  for (let i = 0; i < content.length; i++) {
    if (content[i] === '{') openBraces++;
    else if (content[i] === '}') openBraces--;
    if (openBraces < 0) {
      console.error(`[FAIL] CSS bracket mismatch in ${relPath}`);
      errors++;
      return;
    }
  }
  if (openBraces !== 0) {
    console.error(`[FAIL] CSS bracket balance error (unclosed ${openBraces}) in ${relPath}`);
    errors++;
    return;
  }
  console.log(`[PASS] CSS bracket balance verified: ${relPath}`);
}

console.log('\n--- 1. Checking Created Web Shell Primitives ---');
const webShellFiles = [
  'apps/web/lib/shell/ShellContext.tsx',
  'apps/web/lib/shell/useShell.ts',
  'apps/web/lib/shell/AppHeader.tsx',
  'apps/web/lib/shell/AppSidebar.tsx',
  'apps/web/lib/shell/MainContent.tsx',
  'apps/web/lib/shell/ContentContainer.tsx',
  'apps/web/lib/shell/PageHeader.tsx',
  'apps/web/lib/shell/PageSection.tsx',
  'apps/web/lib/shell/MobileBottomNav.tsx',
  'apps/web/lib/shell/OverlayLayer.tsx',
  'apps/web/lib/shell/AppShell.tsx',
  'apps/web/lib/shell/index.ts',
];
webShellFiles.forEach(checkFileExists);

console.log('\n--- 2. Checking Created Mobile Shell Primitives ---');
const mobileShellFiles = [
  'apps/mobile/src/shell/MobileAppShell.tsx',
  'apps/mobile/src/shell/MobileHeader.tsx',
  'apps/mobile/src/shell/MobileBottomNav.tsx',
  'apps/mobile/src/shell/ScreenContainer.tsx',
  'apps/mobile/src/shell/MobileOverlayLayer.tsx',
  'apps/mobile/src/shell/index.ts',
];
mobileShellFiles.forEach(checkFileExists);

console.log('\n--- 3. Checking Core Application Shell & Documentation ---');
checkFileExists('apps/web/components/Shell.tsx');
checkFileExists('apps/web/app/globals.css');
checkFileExists('apps/mobile/App.tsx');
checkFileExists('docs/UNIFIED_APPLICATION_SHELL.md');

console.log('\n--- 4. Checking CSS Shell Architecture & Layout Modes ---');
checkCssBrackets('apps/web/app/globals.css');
checkContentIncludes('apps/web/app/globals.css', [
  '.app-shell.minimal-mode',
  '.app-shell.immersive-mode',
  '.main--minimal',
  '.main--immersive',
  '.content-container',
  '.page-header',
  '.page-section',
  '.overlay-layer',
  '.layout-split',
]);

console.log('\n--- 5. Checking Web Shell Composition & Accessibility Integration ---');
checkContentIncludes('apps/web/components/Shell.tsx', [
  'ShellProvider',
  'AppSidebar',
  'AppHeader',
  'MainContent',
  'MobileBottomNav',
  'OverlayLayer',
  'SkipToContent',
  'SpaceBackground',
]);

checkContentIncludes('apps/web/lib/shell/MainContent.tsx', [
  'as ?? (layoutMode === \'minimal\' ? \'div\' : \'main\')',
  'main--minimal',
  'main--immersive',
  'secondaryContent',
]);

checkContentIncludes('apps/web/lib/shell/AppSidebar.tsx', [
  'role={sidebarOpen ? \'dialog\' : undefined}',
  'aria-modal={sidebarOpen || undefined}',
  'aria-expanded={expanded}',
  'aria-current={active ? \'page\' : undefined}',
  'DEFAULT_NAV_GROUPS',
]);

checkContentIncludes('apps/web/lib/shell/OverlayLayer.tsx', [
  'FocusTrap',
  'role="dialog"',
  'aria-modal="true"',
  'closeOverlay',
]);

console.log('\n--- 6. Checking Mobile Shell Composition & Accessibility Integration ---');
checkContentIncludes('apps/mobile/App.tsx', [
  'MobileAppShell',
  'MobileBottomNav',
  'ScreenContainer',
]);

checkContentIncludes('apps/mobile/src/shell/MobileAppShell.tsx', [
  'SafeAreaView',
  'accessibilityRole="alert"',
  'accessibilityLiveRegion="assertive"',
  'useTheme',
]);

checkContentIncludes('apps/mobile/src/shell/MobileBottomNav.tsx', [
  'accessibilityRole="tablist"',
  'accessibilityRole="tab"',
  'minWidth: 44',
  'minHeight: 44',
  'allowFontScaling={true}',
  'theme.colors.nav',
]);

console.log('\n--- 7. Checking Layout Mode Definitions ---');
checkContentIncludes('apps/web/lib/shell/ShellContext.tsx', [
  'export type LayoutMode = \'default\' | \'minimal\' | \'immersive\' | \'focused\';',
  'setLayoutMode',
  'setSidebarOpen',
  'setReadingMode',
]);

console.log('\n==============================================');
if (errors === 0) {
  console.log('ALL UNIFIED APPLICATION SHELL VERIFICATION CHECKS PASSED (0 ERRORS)');
  console.log('==============================================');
  process.exit(0);
} else {
  console.error(`VERIFICATION FAILED WITH ${errors} ERROR(S)`);
  console.log('==============================================');
  process.exit(1);
}
