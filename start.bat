@echo off
setlocal

cd /d "%~dp0"

echo Starting TutorConnect...

docker compose up -d --wait

if errorlevel 1 (
    echo PostgreSQL could not start.
    pause
    exit /b 1
)

echo Open http://localhost:3000 in your browser.
call npm run dev

pause
