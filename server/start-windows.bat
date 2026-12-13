@echo off
rem Start the فاتورة server edition on Windows. Needs Node 22.5 or newer.
setlocal
cd /d "%~dp0"

node -e "require('node:sqlite')" >nul 2>&1
if errorlevel 1 (
  echo.
  echo This edition needs Node 22.5 or newer ^(built-in SQLite^).
  echo Installed version:
  node -v
  echo.
  echo Install the current LTS from https://nodejs.org and run this file again.
  pause
  exit /b 1
)

echo.
echo Starting فاتورة on http://localhost:4173
echo Close this window to stop the server.
echo.
node server.js %*
pause
