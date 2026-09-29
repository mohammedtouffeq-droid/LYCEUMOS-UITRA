/**
 * Static Verification Script for Phase 1 / Task 1.4
 * Settings + Control Center Architecture
 */

import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
console.log('Running Phase 1 / Task 1.4 Settings + Control Center Static Verification...');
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

function checkContentExcludes(relPath, forbiddenSnippets) {
  const full = path.join(projectRoot, relPath);
  if (!fs.existsSync(full)) return;
  const content = fs.readFileSync(full, 'utf8');
  for (const snippet of forbiddenSnippets) {
    if (content.includes(snippet)) {
      console.error(`[FAIL] Forbidden snippet found in ${relPath}: "${snippet}"`);
      errors++;
    } else {
      console.log(`[PASS] Verified absent in ${relPath}: "${snippet}"`);
    }
  }
}

console.log('\n--- 1. Checking Created Web Settings Primitives ---');
const webSettingsFiles = [
  'apps/web/lib/settings/types.ts',
  'apps/web/lib/settings/SettingsRegistry.ts',
  'apps/web/lib/settings/SettingsContext.tsx',
  'apps/web/lib/settings/useSettings.ts',
  'apps/web/lib/settings/SettingsLayout.tsx',
  'apps/web/lib/settings/SettingsNavigation.tsx',
  'apps/web/lib/settings/SettingsSection.tsx',
  'apps/web/lib/settings/SettingsGroup.tsx',
  'apps/web/lib/settings/SettingsRow.tsx',
  'apps/web/lib/settings/SettingsToggle.tsx',
  'apps/web/lib/settings/SettingsSelect.tsx',
  'apps/web/lib/settings/SettingsSearch.tsx',
  'apps/web/lib/settings/SettingsSaveState.tsx',
  'apps/web/lib/settings/index.ts',
  'apps/web/app/settings/page.tsx',
];
webSettingsFiles.forEach(checkFileExists);

console.log('\n--- 2. Checking Created Mobile Settings Primitives ---');
const mobileSettingsFiles = [
  'apps/mobile/src/settings/types.ts',
  'apps/mobile/src/settings/SettingsRegistry.ts',
  'apps/mobile/src/settings/MobileSettingsRow.tsx',
  'apps/mobile/src/settings/MobileSettingsToggle.tsx',
  'apps/mobile/src/settings/MobileSettingsList.tsx',
  'apps/mobile/src/settings/MobileSettingsDetail.tsx',
  'apps/mobile/src/settings/index.ts',
  'apps/mobile/src/screens/SettingsScreen.tsx',
];
mobileSettingsFiles.forEach(checkFileExists);

console.log('\n--- 3. Checking Modified Core Files & Documentation ---');
checkFileExists('apps/mobile/App.tsx');
checkFileExists('apps/web/lib/shell/AppSidebar.tsx');
checkFileExists('docs/SETTINGS_CONTROL_CENTER.md');

console.log('\n--- 4. Checking Settings Registry Taxonomy ---');
checkContentIncludes('apps/web/lib/settings/SettingsRegistry.ts', [
  "'account'",
  "'appearance'",
  "'language'",
  "'accessibility'",
  "'learning'",
  "'ai'",
  "'notifications'",
  "'privacy'",
  "'security'",
  "'data'",
  "'admin'",
  'searchSettings',
]);

console.log('\n--- 5. Checking Web Settings Page Integration ---');
checkContentIncludes('apps/web/app/settings/page.tsx', [
  'SettingsProvider',
  'SettingsLayout',
  'SettingsNavigation',
  'SettingsSection',
  'SettingsGroup',
  'SettingsRow',
  'useTheme',
  'useI18n',
  'PageHeader',
  'ContentContainer',
]);

console.log('\n--- 6. Checking Mobile Integration & Accessibility ---');
checkContentIncludes('apps/mobile/App.tsx', [
  'SettingsScreen',
  "{id: 'settings', label: 'Settings'}",
]);

checkContentIncludes('apps/mobile/src/settings/MobileSettingsRow.tsx', [
  'minWidth: 44',
  'minHeight: 44',
  'allowFontScaling={true}',
  'maxFontSizeMultiplier={1.8}',
]);

checkContentIncludes('apps/mobile/src/settings/MobileSettingsToggle.tsx', [
  'accessibilityRole="switch"',
  'accessibilityState={{checked: value}}',
]);

console.log('\n--- 7. Checking Navigation Linkage ---');
checkContentIncludes('apps/web/lib/shell/AppSidebar.tsx', [
  "{href: '/settings', labelKey: 'nav.controlCenter'",
]);

console.log('\n--- 8. Checking Account Deletion Safety (No Destructive Execution) ---');
checkContentExcludes('apps/web/app/settings/page.tsx', [
  'DELETE',
  '/api/advanced/privacy/account',
  'href="/advanced"',
]);
checkContentIncludes('apps/web/app/settings/page.tsx', [
  'FUTURE / NOT CONNECTED',
  'Future / Dedicated destructive workflow required',
]);
checkContentIncludes('apps/web/lib/settings/SettingsRegistry.ts', [
  "id: 'data.delete_account'",
  "scope: 'future'",
  "isFuture: true",
]);

console.log('\n--- 9. Checking Theme vs Accessibility Ownership Separation ---');
checkContentExcludes('apps/web/lib/settings/SettingsContext.tsx', [
  'auto_theme',
]);
checkContentIncludes('apps/web/lib/settings/SettingsRegistry.ts', [
  "id: 'appearance.auto_theme'",
  "scope: 'local'",
]);
checkContentIncludes('docs/SETTINGS_CONTROL_CENTER.md', [
  'Theme Ownership**: Theme selection, palette switching, and "Follow System Theme" behavior are strictly owned by the **Task 1.1 Theme System**',
  'FUTURE / NOT CONNECTED',
  'EXPLICITLY NOT EXECUTED',
]);

console.log('\n==============================================');
if (errors === 0) {
  console.log('ALL SETTINGS & CONTROL CENTER VERIFICATION CHECKS PASSED (0 ERRORS)');
  console.log('==============================================');
  process.exit(0);
} else {
  console.error(`SETTINGS VERIFICATION FAILED WITH ${errors} ERROR(S)`);
  console.log('==============================================');
  process.exit(1);
}
