@echo off
title AI Interview Agent Launcher
echo =======================================================
echo    Starting AI Technical Interview Agent
echo    Backend (FastAPI: 8001) + Frontend (Next.js: 3000)
echo =======================================================

echo.
echo 1. Starting FastAPI Backend on Port 8001...
start "AI Backend (Port 8001)" cmd /k "cd /d %~dp0backend && .\venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8001 --reload"

echo.
echo 2. Waiting 3 seconds for Backend initialization...
ping 127.0.0.1 -n 3 >nul

echo.
echo 3. Starting Next.js Frontend on Port 3000...
start "AI Frontend (Port 3000)" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo 4. Waiting 3 seconds and opening http://localhost:3000 in your browser...
ping 127.0.0.1 -n 3 >nul
start http://localhost:3000

echo.
echo =======================================================
echo    Both Backend and Frontend are now running!
echo =======================================================
