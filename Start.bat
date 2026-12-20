@echo off
setlocal
cd /d "%~dp0"
echo ============================================
echo       Little English - Local Launcher
echo ============================================
where py.exe >nul 2>nul || (echo Python 3 is required. Install Python 3 and enable the py launcher.& pause& exit /b 1)
if exist "%~dp0certs\little-english-cert.pem" if exist "%~dp0certs\little-english-key.pem" (
  set "LE_HTTPS_CERT=%~dp0certs\little-english-cert.pem"
  set "LE_HTTPS_KEY=%~dp0certs\little-english-key.pem"
  echo Trusted local HTTPS certificate pair detected.
)
py -3 "%~dp0tools\server.py"
if errorlevel 1 (echo Server stopped with an error.& pause)
