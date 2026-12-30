@echo off
echo Starting both Backend and Frontend...
echo.

REM Start backend in new window
start "ScanSOS Backend" cmd /k "mvnw.cmd clean install && mvnw.cmd spring-boot:run"

REM Wait a bit for backend to start
timeout /t 5 /nobreak >nul

REM Start frontend in new window
start "ScanSOS Frontend" cmd /k "cd frontend && npm install && npm run dev"

echo.
echo Both servers are starting in separate windows...
echo Backend: http://localhost:8080
echo Frontend: http://localhost:3000
echo.
pause

