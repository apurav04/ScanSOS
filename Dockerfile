# Stage 1: build the website
FROM node:20-alpine AS frontend
ENV NODE_OPTIONS="--max-old-space-size=512"
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: build the backend, with the website inside it
FROM maven:3.9-eclipse-temurin-17 AS backend
WORKDIR /app
COPY pom.xml ./
RUN mvn -q dependency:go-offline
COPY src ./src
COPY --from=frontend /frontend/dist ./src/main/resources/static
ENV MAVEN_OPTS="-Xmx768m"
RUN mvn -q -DskipTests package

# Stage 3: run it — one process serves both the API and the website
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=backend /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
