# Stage 1: build the React app.
FROM node:24-slim AS frontend
WORKDIR /app
COPY shelfshare-frontend/package.json shelfshare-frontend/package-lock.json ./
RUN npm ci
COPY shelfshare-frontend/ ./
RUN npm run build

# Stage 2: build the Spring Boot jar with the React files inside it.
FROM eclipse-temurin:21-jdk AS backend
WORKDIR /app
COPY shelfshare-backend/ ./
COPY --from=frontend /app/dist/ src/main/resources/static/
# Strip Windows line endings so the wrapper runs on Linux.
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw
# Tests need a database, so they run outside the image build.
RUN ./mvnw -B -Dmaven.test.skip=true package

# Stage 3: small runtime image.
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=backend /app/target/*.jar app.jar
USER 1000
# Keep the heap within the 512 MB container limit.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=60", "-jar", "app.jar"]