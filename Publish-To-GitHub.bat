@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0Publish-To-GitHub.ps1"
if errorlevel 1 (
  echo.
  echo Publishing did not complete. Read the error above.
) else (
  echo.
  echo GitHub publishing completed.
)
pause
