@echo off
setlocal
cd /d "%~dp0"
echo ============================================
echo       Little English - Local Launcher
echo ============================================
where py.exe >nul 2>nul || (echo Python 3 is required. Install Python 3 and enable the py launcher.& pause& exit /b 1)
py -3 "%~dp0tools\server.py"
if errorlevel 1 (echo Server stopped with an error.& pause)
