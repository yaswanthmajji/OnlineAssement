@echo off
title ProctorGuard Server Launcher
echo ====================================================
echo Starting ProctorGuard Backend & Frontend Servers...
echo ====================================================

start "ProctorGuard Backend (Port 5000)" cmd /k "cd /d d:\online_assesment\backend && node server.js"
start "ProctorGuard Frontend (Port 5173)" cmd /k "cd /d d:\online_assesment\frontend && npm run dev"

echo.
echo Both servers have been launched in separate windows!
echo - Backend:  http://localhost:5000
echo - Frontend: http://localhost:5173
echo.
pause
