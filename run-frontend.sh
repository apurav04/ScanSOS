#!/bin/bash

echo "Starting React Frontend..."
echo ""

cd frontend

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

echo ""
echo "Starting development server on http://localhost:3000"
npm run dev




