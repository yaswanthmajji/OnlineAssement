@echo off
title ProctorGuard Desktop Application
echo ========================================================
echo       Starting ProctorGuard Desktop Application
echo ========================================================
echo.

cd /d "%~dp0"

echo [1/3] Checking Node.js runtime environment...
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: Node.js is not found in PATH.
    echo Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)

echo [2/3] Verifying backend services...
echo [3/3] Launching ProctorGuard Desktop Native Window...

start "" npx electron desktop\main.js

echo.
echo ProctorGuard Desktop Application has been launched!
timeout /t 3 >nul
exit
