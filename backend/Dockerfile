# syntax=docker/dockerfile:1

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copy build props and project files first for Docker layer caching
COPY Directory.Build.props Directory.Packages.props WorkflowEngine.sln ./
COPY src/WorkflowEngine.Domain/WorkflowEngine.Domain.csproj src/WorkflowEngine.Domain/
COPY src/WorkflowEngine.Application/WorkflowEngine.Application.csproj src/WorkflowEngine.Application/
COPY src/WorkflowEngine.Infrastructure/WorkflowEngine.Infrastructure.csproj src/WorkflowEngine.Infrastructure/
COPY src/WorkflowEngine.Api/WorkflowEngine.Api.csproj src/WorkflowEngine.Api/
COPY tests/WorkflowEngine.ArchitectureTests/WorkflowEngine.ArchitectureTests.csproj tests/WorkflowEngine.ArchitectureTests/

RUN dotnet restore tests/WorkflowEngine.ArchitectureTests/WorkflowEngine.ArchitectureTests.csproj

# Copy full source + architecture tests, enforce NetArchTest gate before publish
COPY src/ src/
COPY tests/WorkflowEngine.ArchitectureTests/ tests/WorkflowEngine.ArchitectureTests/

RUN dotnet test tests/WorkflowEngine.ArchitectureTests/WorkflowEngine.ArchitectureTests.csproj \
    -c Release \
    --no-restore \
    --verbosity minimal

RUN dotnet publish src/WorkflowEngine.Api/WorkflowEngine.Api.csproj \
    -c Release \
    -o /app/publish \
    --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

# Install curl for container healthchecks, then clean apt cache
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

# Prepare writable persistent directories for non-root app user
RUN mkdir -p /var/lib/tamam/attachments /home/app/.aspnet/DataProtection-Keys \
    && chown -R app:app /var/lib/tamam /home/app/.aspnet

COPY --from=build --chown=app:app /app/publish ./

ENV ASPNETCORE_URLS=http://+:8080 \
    DOTNET_EnableDiagnostics=0 \
    BlobStorage__RootPath=/var/lib/tamam/attachments

EXPOSE 8080

USER app

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD curl -fsS http://localhost:8080/health || exit 1

ENTRYPOINT ["dotnet", "WorkflowEngine.Api.dll"]
