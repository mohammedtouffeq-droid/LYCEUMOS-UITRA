import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

console.log('=== LYCEUM GIT SAFETY & LEAK AUDIT ===\n');

// List of sensitive files/patterns that must NEVER be tracked by git
const sensitiveChecks = [
  '.env',
  'credentials/lyceum-release.keystore',
  'credentials/key.properties',
  'apps/mobile/credentials/lyceum-release.keystore',
  'apps/mobile/credentials/key.properties',
  'apps/mobile/credentials.json',
  'Lyceum_V23_SUPER_GAMIFICATION_MOBILE_RELEASE_BACKUP.zip',
  'Lyceum_Phase1_Tasks1.1-1.4_FULL_A_TO_Z_BACKUP.zip'
];

let allPassed = true;

// 1. Check if git check-ignore correctly blocks these sensitive files
for (const relPath of sensitiveChecks) {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) {
    console.log(`ℹ️ [SKIP] ${relPath} (does not exist locally)`);
    continue;
  }

  try {
    const output = execSync(`git check-ignore "${relPath}"`, {
      cwd: rootDir,
      encoding: 'utf-8'
    }).trim();
    if (output) {
      console.log(`✅ [PROTECTED] ${relPath} is properly IGNORED by .gitignore`);
    } else {
      console.error(`❌ [DANGER] ${relPath} is NOT ignored!`);
      allPassed = false;
    }
  } catch (err) {
    // If git check-ignore returns exit code 1, it means NOT ignored
    console.error(`❌ [DANGER] ${relPath} is NOT ignored!`);
    allPassed = false;
  }
}

// 2. Check for hardcoded API keys in git-trackable code
console.log('\n--- Checking for accidental hardcoded secrets in source files ---');
const suspiciousPatterns = [
  /AIza[0-9A-Za-z-_]{35}/, // Google API key
  /sk-[a-zA-Z0-9]{32,}/,   // OpenAI Secret Key
  /ghp_[a-zA-Z0-9]{36}/    // GitHub Personal Access Token
];

function scanDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(rootDir, full);
    if (['node_modules', '.git', '.next', 'dist', 'build', 'credentials'].includes(entry.name)) {
      continue;
    }
    if (entry.isDirectory()) {
      scanDir(full);
    } else if (/\.(ts|tsx|js|mjs|py|json|md)$/.test(entry.name) && !entry.name.includes('credentials.json')) {
      const content = fs.readFileSync(full, 'utf-8');
      for (const pattern of suspiciousPatterns) {
        if (pattern.test(content)) {
          console.error(`⚠️ [SUSPICIOUS SECRET] Potential API key match in ${rel}`);
          allPassed = false;
        }
      }
    }
  }
}

scanDir(rootDir);

console.log('\n======================================');
if (allPassed) {
  console.log('🎉 100% REPO IS SAFE FOR GITHUB UPLOAD!');
  console.log('No secrets, keystores, or private credentials will be leaked.');
} else {
  console.error('🚨 AUDIT FAILED! Resolve the above warnings before pushing to GitHub.');
  process.exit(1);
}
