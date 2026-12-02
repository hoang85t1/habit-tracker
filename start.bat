@echo off
REM Double-click to run Habit Tracker on this laptop (http://localhost:5173)
REM Close this window or press Ctrl+C to stop.
chcp 65001 >nul
cd /d "%~dp0"
python server.py %*
pause
