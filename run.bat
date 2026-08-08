@echo off
title AI Interview Agent Launcher
echo =======================================================
echo    Starting AI Technical Interview Agent
echo    Backend (FastAPI: 8000) + Frontend (Next.js: 3000)
echo =======================================================

echo.
echo 1. Starting FastAPI Backend on Port 8000...
start "AI Backend (Port 8000)" cmd /k "cd /d %~dp0backend && .\venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload"

echo.
echo 2. Waiting 3 seconds for Backend initialization...
timeout /t 3 /nobreak >nul

echo.
echo 3. Starting Next.js Frontend on Port 3000...
start "AI Frontend (Port 3000)" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo 4. Waiting 3 seconds and opening http://localhost:3000 in your browser...
timeout /t 3 /nobreak >nul
start http://localhost:3000

echo.
echo =======================================================
echo    Both Backend and Frontend are now running!
echo =======================================================
