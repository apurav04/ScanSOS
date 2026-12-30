@echo off
echo Starting React Frontend...
echo.
cd frontend
if not exist node_modules (
    echo Installing dependencies...
    call npm install
)
echo.
echo Starting development server on http://localhost:3000
call npm run dev
pause




