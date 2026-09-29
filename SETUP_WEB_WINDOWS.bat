@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo ==============================================
echo Lyceum / EduCore - Web Setup + Verification
echo ==============================================

echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [FAIL] Node.js is not installed.
  echo        Required: Node.js 22.16.x
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [FAIL] npm is not installed / not on PATH.
  exit /b 1
)

for /f "delims=" %%V in ('node -p "process.versions.node"') do set NODE_VER=%%V
for /f "delims=" %%V in ('npm -v') do set NPM_VER=%%V

echo Node: %NODE_VER%
echo npm : %NPM_VER%
echo.

pushd apps\web

echo [1/4] Checking npm registry connectivity...
node ..\..\scripts\npm_diagnose.mjs
if errorlevel 2 (
  echo.
  echo [BLOCKED] This machine cannot resolve registry.npmjs.org.
  echo            npm install cannot download the real dependency tree.
  popd
  exit /b 2
)
if errorlevel 1 (
  echo [FAIL] npm registry preflight failed.
  popd
  exit /b 1
)

echo.
echo [2/4] Installing REAL dependencies...
npm install --ignore-scripts --no-audit --no-fund
if errorlevel 1 (
  echo [FAIL] npm install failed.
  popd
  exit /b 1
)

echo.
echo [3/4] TypeScript typecheck...
npm run typecheck
if errorlevel 1 (
  echo [FAIL] TypeScript typecheck failed.
  popd
  exit /b 1
)

echo.
echo [4/4] Next.js production build...
npm run build
if errorlevel 1 (
  echo [FAIL] Next.js production build failed.
  popd
  exit /b 1
)

popd
echo.
echo ==============================================
echo [PASS] Web dependencies + typecheck + build OK
echo ==============================================
exit /b 0
