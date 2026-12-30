@echo off
echo Starting Spring Boot Backend...
echo.
echo Using Maven Wrapper (no Maven installation needed)...
echo.
call mvnw.cmd clean install
if %errorlevel% neq 0 (
    echo Build failed!
    pause
    exit /b %errorlevel%
)
echo.
echo Starting server on http://localhost:8080
call mvnw.cmd spring-boot:run
pause

