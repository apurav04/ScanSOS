#!/bin/bash

echo "Starting both Backend and Frontend..."
echo ""

# Start backend in new Git Bash window
start "ScanSOS Backend" bash -c "mvn clean install && mvn spring-boot:run"

# Wait a bit for backend to start
sleep 5

# Start frontend in new Git Bash window
start "ScanSOS Frontend" bash -c "cd frontend && npm install && npm run dev"

echo ""
echo "Both servers are starting in separate windows..."
echo "Backend: http://localhost:8080"
echo "Frontend: http://localhost:3000"
echo ""




