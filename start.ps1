Write-Host "=======================================================" -ForegroundColor Cyan
Write-Host "   Starting AI Technical Interview Agent" -ForegroundColor Cyan
Write-Host "   Backend (FastAPI: 8001) + Frontend (Next.js: 8000)" -ForegroundColor Cyan
Write-Host "=======================================================" -ForegroundColor Cyan

$rootDir = $PSScriptRoot

# 1. Start Backend
Write-Host "`n1. Starting FastAPI Backend on Port 8001..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$rootDir\backend'; .\venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8001 --reload"

# 2. Wait
Start-Sleep -Seconds 3

# 3. Start Frontend
$frontendPort = 8000
Write-Host "2. Starting Next.js Frontend on Port $frontendPort..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$rootDir\frontend'; $env:PORT=$frontendPort; npm run dev"

# 4. Open Browser
Start-Sleep -Seconds 3
Write-Host "`n3. Opening http://localhost:$frontendPort in your browser..." -ForegroundColor Green
Start-Process "http://localhost:$frontendPort"

Write-Host "`nBoth services are now running!" -ForegroundColor Green
