using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Npgsql;
using Testcontainers.PostgreSql;
using WorkflowEngine.Application.Common.Interfaces;
using WorkflowEngine.Application.Common.Security;
using WorkflowEngine.Domain.Entities;
using WorkflowEngine.Domain.Repositories;
using WorkflowEngine.Infrastructure.Persistence;
using Xunit;

namespace WorkflowEngine.Infrastructure.IntegrationTests.Persistence;

/// <summary>
/// End-to-end PostgreSQL verification suite:
/// applies all EF Core migrations via MigrateAsync(), executes DatabaseInitializer seeding,
/// verifies DataProtectionKeys persistence, and runs full read/write cycles on
/// WorkflowInstance (with InstanceEvent, NodeExecution, WorkflowToken), SmartFormVersion,
/// SmartObject JSONB search, and encrypted Connection.
/// Uses an isolated temporary database on the configured PostgreSQL instance when reachable,
/// or falls back to Testcontainers PostgreSQL when Docker is available.
/// </summary>
public class PostgresProviderVerificationTests
{
    [Fact]
    public async Task Postgres_MigrateSeedAndFullCrudCycle_SucceedsEndToEnd()
    {
        await using var harness = await PostgresTestHarness.TryCreateAsync();
        if (harness is null)
        {
            // Neither local PostgreSQL nor Docker daemon is available in this environment.
            return;
        }

        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Database:Provider"] = "postgres",
                ["Database:ConnectionString"] = harness.ConnectionString
            })
            .Build();

        var services = new ServiceCollection();
        services.AddSingleton<IConfiguration>(configuration);
        services.AddLogging(b => b.SetMinimumLevel(LogLevel.Warning));
        services.AddInfrastructure(configuration);

        await using var serviceProvider = services.BuildServiceProvider();

        // 1. Apply all EF Core migrations explicitly via MigrateAsync() + run DatabaseInitializer seeding
        using (var scope = serviceProvider.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<WorkflowEngineDbContext>();
            db.Database.IsNpgsql().Should().BeTrue();

            await db.Database.MigrateAsync();

            var applied = (await db.Database.GetAppliedMigrationsAsync()).ToList();
            var pending = (await db.Database.GetPendingMigrationsAsync()).ToList();
            applied.Count.Should().BeGreaterThanOrEqualTo(24);
            pending.Should().BeEmpty();
        }

        await serviceProvider.InitializeDatabaseAsync();

        // Verify seeded users, primary admin, settings, and SmartForm
        using (var scope = serviceProvider.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<WorkflowEngineDbContext>();
            var userRepo = scope.ServiceProvider.GetRequiredService<ISystemUserRepository>();

            var admin = await userRepo.GetByEmailAsync("ADMIN@TAMAM.LOCAL");
            admin.Should().NotBeNull("case-insensitive email lookup must work on PostgreSQL");
            admin!.Role.Should().Be(DatabaseInitializer.PrimaryAdminRole);

            (await db.SystemSettings.CountAsync()).Should().BeGreaterThanOrEqualTo(5);
            (await db.SmartForms.CountAsync()).Should().BeGreaterThanOrEqualTo(1);
            (await db.SmartFormVersions.CountAsync()).Should().BeGreaterThanOrEqualTo(1);
        }

        // 2. Verify DataProtectionKeys persistence + Connection encryption round-trip
        string connectionId;
        using (var scope = serviceProvider.CreateScope())
        {
            var protector = scope.ServiceProvider.GetRequiredService<ISecretProtector>();
            var connRepo = scope.ServiceProvider.GetRequiredService<IConnectionRepository>();
            var db = scope.ServiceProvider.GetRequiredService<WorkflowEngineDbContext>();

            const string rawSecret = "{\"token\":\"pg-verify-secret-99\"}";
            var cipher = protector.Protect(rawSecret, SecretPurposes.Connections);
            protector.Unprotect(cipher, SecretPurposes.Connections).Should().Be(rawSecret);

            var connection = new Connection(
                id: $"conn-pg-{Guid.NewGuid():N}"[..20],
                name: $"pg-verify-conn-{Guid.NewGuid():N}"[..24],
                baseUrl: "https://api.example.com",
                authType: "bearer",
                secretRef: null,
                allowedHostsJson: """["api.example.com"]""",
                defaultHeadersJson: null,
                createdBy: "admin@tamam.local",
                serviceType: "rest",
                secretSource: "internal_encrypted",
                encryptedCredentialsJson: cipher);

            connRepo.Add(connection);
            await db.SaveChangesAsync();
            connectionId = connection.Id;

            var keysCount = await db.DataProtectionKeys.CountAsync();
            keysCount.Should().BeGreaterThan(0, "DataProtection key ring must be persisted in PostgreSQL");
        }

        using (var scope = serviceProvider.CreateScope())
        {
            var connRepo = scope.ServiceProvider.GetRequiredService<IConnectionRepository>();
            var protector = scope.ServiceProvider.GetRequiredService<ISecretProtector>();

            var reloaded = await connRepo.GetByIdAsync(connectionId);
            reloaded.Should().NotBeNull();
            reloaded!.EncryptedCredentialsJson.Should().NotBeNullOrWhiteSpace();
            protector.Unprotect(reloaded.EncryptedCredentialsJson!, SecretPurposes.Connections)
                .Should().Be("{\"token\":\"pg-verify-secret-99\"}");
        }

        // 3. Verify WorkflowInstance + InstanceEvent + NodeExecution + WorkflowToken + DateTimeKind.Unspecified normalization
        string instanceId;
        using (var scope = serviceProvider.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<WorkflowEngineDbContext>();

            var def = new WorkflowDefinition("pg-verify-wf", "PG Verify Workflow", "PostgreSQL E2E", "Verify", "admin@tamam.local");
            db.WorkflowDefinitions.Add(def);
            await db.SaveChangesAsync();

            var ver = new WorkflowVersion(def.DefinitionId, 1, """{"nodes":[],"edges":[]}""", "admin@tamam.local", "Initial", isActive: true);
            db.WorkflowVersions.Add(ver);
            await db.SaveChangesAsync();

            instanceId = $"inst-pg-{Guid.NewGuid():N}"[..20];
            var instance = new WorkflowInstance(instanceId, ver.VersionId, "admin@tamam.local", "n-start", """{"env":"postgres"}""");
            db.WorkflowInstances.Add(instance);

            db.InstanceEvents.Add(new InstanceEvent(instanceId, 1, "InstanceStarted", "n-start", "admin@tamam.local", "user", """{"source":"postgres"}"""));
            db.NodeExecutions.Add(new NodeExecution(instanceId, "n-start", "start", "Start"));
            db.WorkflowTokens.Add(new WorkflowToken($"tok-{Guid.NewGuid():N}"[..16], instanceId, "n-start"));

            // Also verify Unspecified DateTimeKind is safely normalized to UTC for Npgsql timestamptz
            var unspecifiedFrom = new DateTime(2026, 11, 28, 10, 0, 0, DateTimeKind.Unspecified);
            var unspecifiedTo = new DateTime(2026, 12, 28, 10, 0, 0, DateTimeKind.Unspecified);
            db.DelegationRules.Add(new DelegationRule("del-pg-utc", "usr-1", "usr-2", "*", unspecifiedFrom, unspecifiedTo, "admin@tamam.local"));

            await db.SaveChangesAsync();
        }

        using (var scope = serviceProvider.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<WorkflowEngineDbContext>();

            var loadedInst = await db.WorkflowInstances.AsNoTracking().FirstOrDefaultAsync(i => i.InstanceId == instanceId);
            loadedInst.Should().NotBeNull();
            (await db.InstanceEvents.CountAsync(e => e.InstanceId == instanceId)).Should().Be(1);
            (await db.NodeExecutions.CountAsync(n => n.InstanceId == instanceId)).Should().Be(1);
            (await db.WorkflowTokens.CountAsync(t => t.InstanceId == instanceId)).Should().Be(1);
        }

        // 4. Verify SmartFormVersion + SmartFormSubmission (JSONB) + SmartObject (JSONB ILIKE lookup)
        using (var scope = serviceProvider.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<WorkflowEngineDbContext>();
            var soRepo = scope.ServiceProvider.GetRequiredService<ISmartObjectRepository>();

            var form = new SmartFormEntity(
                id: $"sf-pg-{Guid.NewGuid():N}"[..18],
                name: "PgVerifyForm",
                title: "PG Verify Form",
                description: "JSONB form",
                category: "Verify",
                fieldsJson: """[{"id":"f1","name":"Title","label":"Title","type":"text","required":true}]""",
                linkedSmartObjectId: null,
                linkedWorkflowKey: null,
                status: "Published",
                publishImmediately: true,
                publishedBy: "admin@tamam.local");

            db.SmartForms.Add(form);
            await db.SaveChangesAsync();

            var publishedVersion = await db.SmartFormVersions
                .AsNoTracking()
                .FirstOrDefaultAsync(v => v.SmartFormId == form.Id);
            publishedVersion.Should().NotBeNull();
            publishedVersion!.VersionNumber.Should().Be(1);

            var submission = new SmartFormSubmissionEntity(
                id: $"sub-pg-{Guid.NewGuid():N}"[..18],
                smartFormId: form.Id,
                dataJson: """{"Title":"PostgreSQL JSONB Payload"}""",
                submittedBy: "admin@tamam.local",
                smartFormVersionId: publishedVersion.Id,
                idempotencyKey: $"idem-{Guid.NewGuid():N}"[..16]);

            db.SmartFormSubmissions.Add(submission);
            await db.SaveChangesAsync();

            var so = new SmartObjectEntity(
                id: $"so-pg-{Guid.NewGuid():N}"[..18],
                name: "PgVerifyVendor",
                displayName: "PG Verify Vendor",
                description: "JSONB SmartObject",
                category: "Verify",
                fieldsJson: """[{"name":"Code","type":"text","required":true,"isPrimaryKey":true},{"name":"VendorName","type":"text","required":true}]""");
            await soRepo.AddAsync(so);

            await soRepo.AddRecordAsync(new SmartObjectRecordEntity(
                so.Id,
                "V-PG-100",
                """{"Code":"V-PG-100","VendorName":"Tamam PostgreSQL Corp"}"""));

            var (items, totalCount) = await soRepo.SearchRecordsAsync(so.Id, "postgresql", 1, 10);
            totalCount.Should().Be(1);
            items.Should().ContainSingle(r => r.RecordKey == "V-PG-100");
        }
    }

    internal sealed class PostgresTestHarness : IAsyncDisposable
    {
        private readonly string? _adminConnectionString;
        private readonly string? _tempDatabaseName;
        private readonly PostgreSqlContainer? _container;

        public string ConnectionString { get; }

        private PostgresTestHarness(
            string connectionString,
            string? adminConnectionString = null,
            string? tempDatabaseName = null,
            PostgreSqlContainer? container = null)
        {
            ConnectionString = connectionString;
            _adminConnectionString = adminConnectionString;
            _tempDatabaseName = tempDatabaseName;
            _container = container;
        }

        public static async Task<PostgresTestHarness?> TryCreateAsync()
        {
            // 1. Try configured local PostgreSQL (env var or appsettings.Development.json)
            var baseConnectionString = ResolveConfiguredPostgresConnectionString();
            if (!string.IsNullOrWhiteSpace(baseConnectionString))
            {
                try
                {
                    var builder = new NpgsqlConnectionStringBuilder(baseConnectionString)
                    {
                        Timeout = 3
                    };
                    var adminBuilder = new NpgsqlConnectionStringBuilder(builder.ConnectionString)
                    {
                        Database = "postgres"
                    };

                    var tempDbName = $"tamam_pgtest_{Guid.NewGuid():N}"[..24];
                    await using (var adminConn = new NpgsqlConnection(adminBuilder.ConnectionString))
                    {
                        await adminConn.OpenAsync();
                        await using var cmd = adminConn.CreateCommand();
                        cmd.CommandText = $"""CREATE DATABASE "{tempDbName}";""";
                        await cmd.ExecuteNonQueryAsync();
                    }

                    builder.Database = tempDbName;
                    return new PostgresTestHarness(builder.ConnectionString, adminBuilder.ConnectionString, tempDbName);
                }
                catch
                {
                    // Local PostgreSQL not reachable — fall through to Testcontainers
                }
            }

            // 2. Fallback to Testcontainers PostgreSQL if Docker daemon is available
            try
            {
                var container = new PostgreSqlBuilder()
                    .WithImage("postgres:17-alpine")
                    .WithDatabase("tamam_test")
                    .WithUsername("postgres")
                    .WithPassword("postgres")
                    .Build();

                await container.StartAsync();
                return new PostgresTestHarness(container.GetConnectionString(), container: container);
            }
            catch
            {
                return null;
            }
        }

        private static string? ResolveConfiguredPostgresConnectionString()
        {
            var envCs = Environment.GetEnvironmentVariable("TAMAM_TEST_POSTGRES_CS");
            if (!string.IsNullOrWhiteSpace(envCs))
            {
                return envCs;
            }

            // Walk upward from test bin directory to locate WorkflowEngine.Api/appsettings.Development.json
            var dir = new DirectoryInfo(AppContext.BaseDirectory);
            while (dir is not null)
            {
                var devSettings = Path.Combine(dir.FullName, "backend", "src", "WorkflowEngine.Api", "appsettings.Development.json");
                if (File.Exists(devSettings))
                {
                    var cfg = new ConfigurationBuilder()
                        .AddJsonFile(devSettings, optional: true)
                        .Build();
                    var provider = (cfg["Database:Provider"] ?? string.Empty).Trim().ToLowerInvariant();
                    if (provider is "postgres" or "postgresql" or "npgsql")
                    {
                        return cfg["Database:ConnectionString"];
                    }
                    break;
                }
                dir = dir.Parent;
            }

            return null;
        }

        public async ValueTask DisposeAsync()
        {
            if (_container is not null)
            {
                await _container.DisposeAsync();
                return;
            }

            if (!string.IsNullOrWhiteSpace(_adminConnectionString) && !string.IsNullOrWhiteSpace(_tempDatabaseName))
            {
                try
                {
                    NpgsqlConnection.ClearAllPools();
                    await using var adminConn = new NpgsqlConnection(_adminConnectionString);
                    await adminConn.OpenAsync();
                    await using var cmd = adminConn.CreateCommand();
                    cmd.CommandText = $"""
                        SELECT pg_terminate_backend(pid)
                        FROM pg_stat_activity
                        WHERE datname = '{_tempDatabaseName}' AND pid <> pg_backend_pid();
                        DROP DATABASE IF EXISTS "{_tempDatabaseName}";
                        """;
                    await cmd.ExecuteNonQueryAsync();
                }
                catch
                {
                    // Best-effort cleanup
                }
            }
        }
    }
}
