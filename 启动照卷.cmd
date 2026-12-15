@echo off
cd /d "%~dp0"
where node.exe >nul 2>nul || (echo Please install Node.js 20+ from https://nodejs.org/ & pause & exit /b 1)
node start.cjs
if errorlevel 1 pause
