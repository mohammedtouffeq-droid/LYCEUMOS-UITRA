#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

printf '%s\n' '=============================================='
printf '%s\n' 'Lyceum / EduCore - Web Setup + Verification'
printf '%s\n' '=============================================='

command -v node >/dev/null 2>&1 || { echo '[FAIL] Node.js is not installed. Required: Node.js 22.16.x'; exit 1; }
command -v npm >/dev/null 2>&1 || { echo '[FAIL] npm is not installed / not on PATH.'; exit 1; }

echo "Node: $(node -p 'process.versions.node')"
echo "npm : $(npm -v)"

echo

echo '[1/4] Checking npm registry connectivity...'
node scripts/npm_diagnose.mjs

echo
echo '[2/4] Installing REAL dependencies...'
cd apps/web
npm install --ignore-scripts --no-audit --no-fund

echo
echo '[3/4] TypeScript typecheck...'
npm run typecheck

echo
echo '[4/4] Next.js production build...'
npm run build

echo
echo '[PASS] Web dependencies + typecheck + build OK'
