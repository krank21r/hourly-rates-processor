@echo off
cd /d "%~dp0"

echo Checking for existing processes on port 3001...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3001 ^| findstr LISTENING') do (
    echo Killing process %%a ...
    taskkill /PID %%a /F >nul 2>&1
)

start /b cmd /c "timeout /t 20 /nobreak >nul && start "" http://localhost:3001"
npm run dev
pause
