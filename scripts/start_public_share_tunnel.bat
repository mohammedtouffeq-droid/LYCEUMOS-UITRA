@echo off
title Lyceum Public Worldwide Sharing Tunnel
echo ========================================================
echo   LYCEUM GLOBAL LEARNING OS - PUBLIC SHARING TUNNEL
echo ========================================================
echo.
echo Starting secure HTTPS tunnel for port 3000 (Frontend + Backend API)...
echo.
echo This link can be opened by ANYONE on ANY phone or laptop
echo anywhere in the world without being on your Wi-Fi!
echo.
npx --yes cloudflared tunnel --url http://localhost:3000
pause
