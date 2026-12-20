@echo off
setlocal

cd /d "%~dp0"

echo ============================================
echo       TutorConnect Local Installation
echo ============================================
echo.

if not exist ".env" (
    echo No .env file found.
    echo Run: python create_env.py
    pause
    exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
    echo Node.js is not installed.
    pause
    exit /b 1
)

where docker >nul 2>nul
if errorlevel 1 (
    echo Docker Desktop is not installed.
    pause
    exit /b 1
)

echo Starting PostgreSQL...
docker compose up -d --wait

if errorlevel 1 goto failed

echo Installing Node.js dependencies...
call npm install

if errorlevel 1 goto failed

echo Generating Prisma Client...
call npx prisma generate

if errorlevel 1 goto failed

echo Creating database migration...
call npx prisma migrate dev --name initial

if errorlevel 1 goto failed

echo Creating administrator account...
call npm run db:seed

if errorlevel 1 goto failed

echo Checking TypeScript...
call npm run typecheck

if errorlevel 1 goto failed

echo.
echo ============================================
echo Installation completed.
echo Run start.bat to open the website.
echo Login credentials are in the .env file.
echo ============================================
pause
exit /b 0

:failed
echo.
echo Installation failed.
echo Read the error messages above.
pause
exit /b 1
