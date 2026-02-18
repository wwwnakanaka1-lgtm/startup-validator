@echo off
setlocal enabledelayedexpansion
title [Dev] Startup Validator - Launcher

set BACKEND_PORT=8000
set FRONTEND_PORT=3000
set VENV=C:\Users\wwwhi\.venv
set PROJECT_DIR=%~dp0
rem GROQ_API_KEY should be set as a system/user environment variable
if not defined GROQ_API_KEY (
    echo [WARN] GROQ_API_KEY is not set. AI features will not work.
    echo        Set it via: setx GROQ_API_KEY "your-key-here"
)

echo ========================================
echo   Startup Validator - Launcher
echo ========================================
echo.

echo [1/4] Checking ports...

rem --- Backend port detection ---
set PORT=!BACKEND_PORT!
:find_backend_port
netstat -ano 2>nul | findstr ":!PORT! " | findstr "LISTENING" >nul 2>&1
if !errorlevel!==0 (
    echo [WARN] Port !PORT! is in use, trying next...
    set /a PORT+=1
    goto :find_backend_port
)
set BACKEND_PORT=!PORT!

rem --- Frontend port detection ---
set PORT=!FRONTEND_PORT!
:find_frontend_port
netstat -ano 2>nul | findstr ":!PORT! " | findstr "LISTENING" >nul 2>&1
if !errorlevel!==0 (
    echo [WARN] Port !PORT! is in use, trying next...
    set /a PORT+=1
    goto :find_frontend_port
)
set FRONTEND_PORT=!PORT!

echo   Backend  : !BACKEND_PORT! ... OK
echo   Frontend : !FRONTEND_PORT! ... OK
echo.

echo [2/4] Checking Python venv...
if not exist "%VENV%\Scripts\python.exe" (
    echo [ERROR] Python venv not found: %VENV%
    pause
    exit /b 1
)
echo   %VENV% ... OK
echo.

echo [3/4] Starting Backend (FastAPI)...
start /min "[API] Startup Validator - :!BACKEND_PORT!" cmd /k "title [API] Startup Validator - :!BACKEND_PORT! && cd /d %PROJECT_DIR%backend && %VENV%\Scripts\python -m uvicorn app.main:app --reload --port !BACKEND_PORT! --host 0.0.0.0"

timeout /t 3 /nobreak >nul

echo [4/4] Starting Frontend (Next.js)...
rem Write .env.local with the correct backend port (most reliable for Next.js)
>"%PROJECT_DIR%frontend\.env.local" echo NEXT_PUBLIC_API_BASE=http://localhost:!BACKEND_PORT!
start /min "[Next.js] Startup Validator - :!FRONTEND_PORT!" cmd /k "title [Next.js] Startup Validator - :!FRONTEND_PORT! && cd /d %PROJECT_DIR%frontend && npm run dev -- --port !FRONTEND_PORT!"

timeout /t 5 /nobreak >nul

echo.
echo ========================================
echo   Started!
echo ========================================
echo.
echo   Frontend : http://localhost:!FRONTEND_PORT!
echo   Backend  : http://localhost:!BACKEND_PORT!
echo   API Docs : http://localhost:!BACKEND_PORT!/docs
echo.
echo   Press Ctrl+C in each window to stop.
echo ========================================
echo.

start http://localhost:!FRONTEND_PORT!
