/**
 * Static Verification Script for Phase 1 / Task 1.1
 * Validates syntax, CSS balances, exports/imports, and token definitions.
 */

import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
console.log('Running Phase 1 / Task 1.1 Static Verification...');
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

function checkCssBrackets(relPath) {
  const full = path.join(projectRoot, relPath);
  if (!fs.existsSync(full)) return;
  const content = fs.readFileSync(full, 'utf8');
  let openBraces = 0;
  for (let i = 0; i < content.length; i++) {
    if (content[i] === '{') openBraces++;
    else if (content[i] === '}') openBraces--;
    if (openBraces < 0) {
      console.error(`[FAIL] CSS bracket mismatch (unmatched closing brace at pos ${i}) in ${relPath}`);
      errors++;
      return;
    }
  }
  if (openBraces !== 0) {
    console.error(`[FAIL] CSS bracket mismatch (unclosed braces: ${openBraces}) in ${relPath}`);
    errors++;
    return;
  }
  console.log(`[PASS] CSS bracket balance verified: ${relPath}`);
}

function checkTokensDeclared(cssPath) {
  const full = path.join(projectRoot, cssPath);
  const content = fs.readFileSync(full, 'utf8');
  const requiredTokens = [
    '--ly-color-bg-canvas',
    '--ly-color-surface-default',
    '--ly-color-surface-elevated',
    '--ly-color-text-primary',
    '--ly-color-text-muted',
    '--ly-color-border-default',
    '--ly-color-primary-base',
    '--ly-color-accent-base',
    '--ly-color-success-base',
    '--ly-color-warning-base',
    '--ly-color-error-base',
    '--ly-color-info-base',
    '--ly-color-focus-ring',
    '--ly-space-4',
    '--ly-radius-md',
    '--ly-font-family-sans',
    '--ly-font-size-base',
    '--ly-motion-duration-normal',
    '--ly-motion-ease-default',
  ];

  for (const token of requiredTokens) {
    if (!content.includes(token)) {
      console.error(`[FAIL] Required token missing from ${cssPath}: ${token}`);
      errors++;
    }
  }
  console.log(`[PASS] Core token suite presence verified: ${cssPath}`);
}

function checkTsImports(tsPath, expectedImports) {
  const full = path.join(projectRoot, tsPath);
  const content = fs.readFileSync(full, 'utf8');
  for (const exp of expectedImports) {
    if (!content.includes(exp)) {
      console.error(`[FAIL] Expected token/import missing in ${tsPath}: ${exp}`);
      errors++;
    }
  }
  console.log(`[PASS] Import references verified: ${tsPath}`);
}

// 1. Files created check
const createdFiles = [
  'apps/web/styles/tokens.css',
  'apps/web/styles/theme.css',
  'apps/web/lib/theme/tokens.ts',
  'apps/web/lib/theme/ThemeContext.tsx',
  'apps/web/lib/theme/useTheme.ts',
  'apps/web/lib/theme/index.ts',
  'apps/mobile/src/theme/tokens.ts',
  'apps/mobile/src/theme/themes.ts',
  'apps/mobile/src/theme/ThemeContext.tsx',
  'apps/mobile/src/theme/useTheme.ts',
  'apps/mobile/src/theme/index.ts',
  'docs/DESIGN_TOKENS_AND_THEMES.md',
];

console.log('\n--- Checking Created Files ---');
createdFiles.forEach(checkFileExists);

// 2. Files modified check
const modifiedFiles = [
  'apps/web/app/globals.css',
  'apps/web/app/layout.tsx',
  'apps/web/components/ThemePicker.tsx',
  'apps/mobile/App.tsx',
];

console.log('\n--- Checking Modified Files ---');
modifiedFiles.forEach(checkFileExists);

// 3. CSS integrity checks
console.log('\n--- Checking CSS Integrity ---');
checkCssBrackets('apps/web/styles/tokens.css');
checkCssBrackets('apps/web/styles/theme.css');
checkCssBrackets('apps/web/app/globals.css');
checkTokensDeclared('apps/web/styles/tokens.css');

// 4. Token & Theme linkage
console.log('\n--- Checking Theme Linkage ---');
checkTsImports('apps/web/app/globals.css', ["@import '../styles/tokens.css';", "@import '../styles/theme.css';"]);
checkTsImports('apps/web/app/layout.tsx', ["import {ThemeProvider} from '../lib/theme';"]);
checkTsImports('apps/web/components/ThemePicker.tsx', ["import {useTheme, THEMES} from '../lib/theme';"]);
checkTsImports('apps/mobile/App.tsx', ["import {ThemeProvider, useTheme} from './src/theme';"]);
checkTsImports('apps/mobile/src/theme/themes.ts', ['cinematicTheme', 'lightTheme', 'darkTheme']);

if (errors === 0) {
  console.log('\n==============================================');
  console.log('ALL STATIC VERIFICATION CHECKS PASSED (0 ERRORS)');
  console.log('==============================================\n');
  process.exit(0);
} else {
  console.error(`\nFAILED with ${errors} error(s).\n`);
  process.exit(1);
}
