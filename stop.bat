@echo off
title Startup Validator - Stop

echo ========================================
echo   Startup Validator - Stopping...
echo ========================================
echo.

rem Kill server windows by title (closes both process and window)
for /f "tokens=2" %%p in ('tasklist /V /FI "WINDOWTITLE eq [API] Startup Validator*" /FO CSV /NH 2^>nul ^| findstr /I "cmd"') do (
    taskkill /PID %%~p /T /F >nul 2>&1
)
for /f "tokens=2" %%p in ('tasklist /V /FI "WINDOWTITLE eq [Next.js] Startup Validator*" /FO CSV /NH 2^>nul ^| findstr /I "cmd"') do (
    taskkill /PID %%~p /T /F >nul 2>&1
)

rem Fallback: kill by window title directly
taskkill /FI "WINDOWTITLE eq [API] Startup Validator*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq [Next.js] Startup Validator*" /T /F >nul 2>&1

rem Fallback: kill by port
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":8000 " ^| findstr "LISTENING"') do (
    taskkill /PID %%a /F >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":3000 " ^| findstr "LISTENING"') do (
    taskkill /PID %%a /F >nul 2>&1
)

echo.
echo   All servers stopped.
echo ========================================
timeout /t 2 /nobreak >nul
