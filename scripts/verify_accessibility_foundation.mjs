/**
 * Static Verification Script for Phase 1 / Task 1.2
 * Validates Accessibility Foundation primitives, CSS utilities, hooks, and integration.
 */

import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
console.log('Running Phase 1 / Task 1.2 Accessibility Foundation Static Verification...');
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

console.log('\n--- 1. Checking Created Web Accessibility Files ---');
const webCreated = [
  'apps/web/lib/accessibility/VisuallyHidden.tsx',
  'apps/web/lib/accessibility/LiveRegion.tsx',
  'apps/web/lib/accessibility/FocusTrap.tsx',
  'apps/web/lib/accessibility/SkipToContent.tsx',
  'apps/web/lib/accessibility/usePrefersReducedMotion.ts',
  'apps/web/lib/accessibility/useAIAccessibility.ts',
  'apps/web/lib/accessibility/form.tsx',
  'apps/web/lib/accessibility/index.ts',
];
webCreated.forEach(checkFileExists);

console.log('\n--- 2. Checking Created Mobile Accessibility Files ---');
const mobileCreated = [
  'apps/mobile/src/accessibility/accessibilityHelpers.ts',
  'apps/mobile/src/accessibility/useMobileAnnounce.ts',
  'apps/mobile/src/accessibility/usePrefersReducedMotion.ts',
  'apps/mobile/src/accessibility/useMobileAIAccessibility.ts',
  'apps/mobile/src/accessibility/AccessibleFormField.tsx',
  'apps/mobile/src/accessibility/index.ts',
];
mobileCreated.forEach(checkFileExists);

console.log('\n--- 3. Checking Documentation & Modified Files ---');
checkFileExists('docs/ACCESSIBILITY_FOUNDATION.md');
checkFileExists('apps/web/app/globals.css');
checkFileExists('apps/web/app/layout.tsx');
checkFileExists('apps/web/components/Shell.tsx');
checkFileExists('apps/mobile/App.tsx');

console.log('\n--- 4. Checking CSS Utilities & Integration ---');
checkCssBrackets('apps/web/app/globals.css');
checkContentIncludes('apps/web/app/globals.css', [
  '.sr-only{',
  '.skip-link{',
  'var(--ly-color-focus-ring',
]);

console.log('\n--- 5. Checking Web Root Integration ---');
checkContentIncludes('apps/web/app/layout.tsx', [
  "import {LiveRegionProvider} from '../lib/accessibility';",
  '<LiveRegionProvider>',
]);

checkContentIncludes('apps/web/components/Shell.tsx', [
  "import {SkipToContent} from '../lib/accessibility';",
  '<SkipToContent />',
]);

console.log('\n--- 6. Checking Mobile Shell Accessibility ---');
checkContentIncludes('apps/mobile/App.tsx', [
  'accessibilityRole="tab"',
  'accessibilityRole="tablist"',
  'allowFontScaling',
  'minWidth: 44',
  'minHeight: 44',
]);

console.log('\n--- 7. Checking AI Accessibility Primitives ---');
checkContentIncludes('apps/web/lib/accessibility/useAIAccessibility.ts', [
  'startGenerating',
  'completeGeneration',
  'aiContainerProps',
]);

checkContentIncludes('apps/mobile/src/accessibility/useMobileAIAccessibility.ts', [
  'AccessibilityInfo.announceForAccessibility',
  'aiAccessibilityProps',
]);

if (errors === 0) {
  console.log('\n======================================================');
  console.log('ALL ACCESSIBILITY FOUNDATION VERIFICATION CHECKS PASSED (0 ERRORS)');
  console.log('======================================================\n');
  process.exit(0);
} else {
  console.error(`\nFAILED with ${errors} error(s).\n`);
  process.exit(1);
}
