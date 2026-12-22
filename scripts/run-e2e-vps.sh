#!/usr/bin/env bash
set -euo pipefail

# Runs NetArchTest architecture gate + Real-Database E2E scenarios against
# the PostgreSQL instance used by the deployed Tamam container on this VPS.
#
# Safety:
# - Reads Database__ConnectionString directly from the running Tamam container in memory
#   (never writes secrets to disk or prints them).
# - TestDatabaseHarness creates an isolated temporary database on the PostgreSQL server
#   and drops it automatically on teardown, leaving production data untouched.

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_CONTAINER="${TAMAM_APP_CONTAINER:-$(docker ps -q --filter 'name=tamamworklfow-app' | head -n 1)}"
DOCKER_NETWORK="${TAMAM_DOCKER_NETWORK:-dokploy-network}"

if [[ -z "${TAMAM_TEST_POSTGRES_CS:-}" ]]; then
  if [[ -z "${APP_CONTAINER}" ]]; then
    echo "ERROR: Could not find running Tamam container (name=tamamworklfow-app) and TAMAM_TEST_POSTGRES_CS is not set." >&2
    exit 1
  fi

  TAMAM_TEST_POSTGRES_CS="$(docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' "${APP_CONTAINER}" \
    | sed -n 's/^Database__ConnectionString=//p' | head -n 1)"

  if [[ -z "${TAMAM_TEST_POSTGRES_CS}" ]]; then
    echo "ERROR: Database__ConnectionString not found in container ${APP_CONTAINER}." >&2
    exit 1
  fi
fi

echo "==> [1/2] Running NetArchTest Architecture Gate..."
echo "==> [2/2] Running Real-Database E2E Scenarios against VPS PostgreSQL (isolated temp DB)..."

docker run --rm \
  --network "${DOCKER_NETWORK}" \
  -v "${REPO_ROOT}:/workspace" \
  -v tamam_nuget_cache:/root/.nuget/packages \
  -w /workspace \
  -e TAMAM_TEST_POSTGRES_CS="${TAMAM_TEST_POSTGRES_CS}" \
  -e DOTNET_HOSTBUILDER__RELOADCONFIGONCHANGE=false \
  mcr.microsoft.com/dotnet/sdk:10.0 \
  bash -c '
    set -euo pipefail
    dotnet test backend/tests/WorkflowEngine.ArchitectureTests/WorkflowEngine.ArchitectureTests.csproj --verbosity minimal
    dotnet test backend/tests/WorkflowEngine.Api.IntegrationTests/WorkflowEngine.Api.IntegrationTests.csproj --filter "Category=E2E" --verbosity minimal
    dotnet test backend/tests/WorkflowEngine.Infrastructure.IntegrationTests/WorkflowEngine.Infrastructure.IntegrationTests.csproj --filter "FullyQualifiedName~PostgresProviderVerificationTests" --verbosity minimal
  '
