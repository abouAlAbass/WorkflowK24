# Lance backend (http://localhost:5000) + frontend (http://localhost:5173) en local, sans Docker.
# La base utilisee est celle de backend\src\WorkflowEngine.Api\appsettings.Development.json
# (PostgreSQL localhost:5432, base "tamam"). Il faut que PostgreSQL tourne.
$root = $PSScriptRoot
$apiCmd = "`$env:ASPNETCORE_ENVIRONMENT='Development'; `$env:Seed__PrimaryAdmin__Email='admin@tamam.local'; `$env:Seed__PrimaryAdmin__Password='Admin@Tamam2026!'; Set-Location '$root\backend\src\WorkflowEngine.Api'; dotnet run --urls http://localhost:5000"
Start-Process powershell -ArgumentList '-NoExit', '-Command', $apiCmd
Set-Location $root
if (-not (Test-Path node_modules)) { npm install }
npm run dev -- --open
