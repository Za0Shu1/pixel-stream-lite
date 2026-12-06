@echo off
setlocal
chcp 65001 >nul
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0diagnostics\ue-exit\capture-process-exit.ps1" %*
set "captureExitCode=%errorlevel%"
echo.
pause
exit /b %captureExitCode%
