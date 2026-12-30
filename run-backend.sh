#!/bin/bash

echo "Starting Spring Boot Backend..."
echo ""

# Build the project
mvn clean install

if [ $? -ne 0 ]; then
    echo "Build failed!"
    exit 1
fi

echo ""
echo "Starting server on http://localhost:8080"
mvn spring-boot:run




