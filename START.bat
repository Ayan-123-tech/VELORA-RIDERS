@echo off
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"
if not exist .next\BUILD_ID call npm run build
start "" /min cmd /c "timeout /t 5 >nul & start http://localhost:3200"
echo VELORA RIDES: http://localhost:3200  (close this window to stop)
call npm run start
pause
