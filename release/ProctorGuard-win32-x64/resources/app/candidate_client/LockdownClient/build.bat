@echo off
echo ===================================================
echo Compiling Windows Exam ^& Interview Lockdown Client
echo ===================================================

set CSC="C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"

if not exist %CSC% (
    echo Error: C# compiler not found at %CSC%
    exit /b 1
)

%CSC% /target:winexe /out:LockdownClient.exe /r:System.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll LockdownApp.cs

if %ERRORLEVEL% equ 0 (
    echo.
    echo ===================================================
    echo BUILD SUCCESSFUL: LockdownClient.exe is ready!
    echo Run with: LockdownClient.exe --token [TOKEN]
    echo ===================================================
) else (
    echo.
    echo BUILD FAILED with error code %ERRORLEVEL%
)
