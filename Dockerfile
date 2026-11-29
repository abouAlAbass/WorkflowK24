# syntax=docker/dockerfile:1

# ==============================================================================
# Stage 1 — Build React 19 + Vite Frontend (served from ASP.NET Core wwwroot)
# ==============================================================================
FROM node:22-alpine AS frontend-build
WORKDIR /frontend

COPY package.json package-lock.json ./
RUN npm ci

COPY index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json tailwind.config.js postcss.config.js ./
COPY public/ public/
COPY src/ src/

ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN npm run build

# ==============================================================================
# Stage 2 — Build & Publish .NET 10 Backend API
# ==============================================================================
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend-build
WORKDIR /src

# Copy build props and project files first for Docker layer caching
COPY backend/Directory.Build.props backend/Directory.Packages.props backend/WorkflowEngine.sln ./
COPY backend/src/WorkflowEngine.Domain/WorkflowEngine.Domain.csproj src/WorkflowEngine.Domain/
COPY backend/src/WorkflowEngine.Application/WorkflowEngine.Application.csproj src/WorkflowEngine.Application/
COPY backend/src/WorkflowEngine.Infrastructure/WorkflowEngine.Infrastructure.csproj src/WorkflowEngine.Infrastructure/
COPY backend/src/WorkflowEngine.Api/WorkflowEngine.Api.csproj src/WorkflowEngine.Api/

RUN dotnet restore src/WorkflowEngine.Api/WorkflowEngine.Api.csproj

# Copy backend source and publish release build
COPY backend/src/ src/
RUN dotnet publish src/WorkflowEngine.Api/WorkflowEngine.Api.csproj \
    --configuration Release \
    --output /app/publish \
    --no-restore

# ==============================================================================
# Stage 3 — Final All-in-One Runtime Image (.NET 10 API + React SPA)
# ==============================================================================
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

# Install curl for container healthchecks, then clean apt cache
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

# Prepare writable persistent directories for non-root app user
RUN mkdir -p /var/lib/tamam/attachments /home/app/.aspnet/DataProtection-Keys \
    && chown -R app:app /var/lib/tamam /home/app/.aspnet

# Copy published backend and compiled SPA into wwwroot
COPY --from=backend-build --chown=app:app /app/publish .
COPY --from=frontend-build --chown=app:app /frontend/dist ./wwwroot

ENV ASPNETCORE_ENVIRONMENT=Production \
    DOTNET_EnableDiagnostics=0 \
    BlobStorage__RootPath=/var/lib/tamam/attachments \
    PORT=10001

EXPOSE 10001

USER app

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD sh -c 'curl -fsS http://localhost:${PORT:-10001}/health || exit 1'

ENTRYPOINT ["sh", "-c", "exec dotnet WorkflowEngine.Api.dll --urls http://0.0.0.0:${PORT:-10001}"]
