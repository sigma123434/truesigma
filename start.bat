@echo off
cd /d "%~dp0"
echo Starting Mini Games Party...
echo.
start "Mini Games - Server" cmd /k ""C:\Program Files\nodejs\node.exe" server\index.js"
timeout /t 2 /nobreak >nul
start "Mini Games - Client" cmd /k "cd client && "C:\Program Files\nodejs\npm.cmd" run dev"
echo.
echo Server: http://localhost:3001
echo Client: http://localhost:5173
echo.
echo Open http://localhost:5173 in your browser.
pause
