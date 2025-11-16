@echo off
setlocal enabledelayedexpansion

echo Starting dependency update process...
echo.

:: Check for Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo Error: Node.js is not installed. Please install Node.js 18+ first.
    exit /b 1
)

:: Get Node version
for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo Node.js %NODE_VERSION% detected
echo.

:: Clean install for main project
echo Updating main project dependencies...
if exist "package-lock.json" (
    del package-lock.json
)
call npm install

echo.
echo Updating dashboard dependencies...
cd dashboard

if exist "package-lock.json" (
    del package-lock.json
)

:: Install dashboard dependencies
call npm install

:: Generate Prisma client
echo.
echo Generating Prisma client...
call npx prisma generate

:: Return to root
cd ..

echo.
echo All dependencies updated successfully!
echo.
echo Next steps:
echo 1. Run 'node scripts\cleanup.js' to remove duplicate files
echo 2. Run 'npm test' to verify everything is working
echo 3. Reload the Chrome extension
echo 4. Start the dashboard with 'cd dashboard ^&^& npm run dev'

endlocal