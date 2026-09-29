@echo off
echo ==============================================================================
echo        LYCEUM UNIVERSAL LEARNING OS - ANDROID RELEASE BUILD PIPELINE
echo ==============================================================================
echo Keystore: credentials/lyceum-release.keystore (4096-bit RSA)
echo Config:   apps/mobile/eas.json + key.properties
echo.
cd apps\mobile

echo [1/3] Verifying release credentials...
if not exist "credentials\lyceum-release.keystore" (
    echo Error: Keystore not found in apps/mobile/credentials!
    exit /b 1
)
echo [PASS] Keystore verified.

echo [2/3] Checking Expo CLI...
call npx -y eas-cli --version

echo [3/3] Ready to build Android Release Artifacts:
echo   - To build Release APK:  npx eas-cli build --platform android --profile production-apk --local
echo   - To build Play AAB:     npx eas-cli build --platform android --profile production --local
echo   - Or Expo Cloud Build:   npx eas-cli build --platform android --profile production
echo ==============================================================================
