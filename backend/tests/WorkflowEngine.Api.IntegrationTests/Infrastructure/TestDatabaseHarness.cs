using Microsoft.EntityFrameworkCore;
using Npgsql;
using Testcontainers.PostgreSql;
using WorkflowEngine.Infrastructure.Persistence;

namespace WorkflowEngine.Api.IntegrationTests.Infrastructure;

/// <summary>
/// Provides isolated per-factory test databases across Windows (LocalDB) and
/// Linux/macOS (shared PostgreSQL container or <c>TAMAM_TEST_POSTGRES_CS</c>).
/// </summary>
public static class TestDatabaseHarness
{
    private static readonly SemaphoreSlim ContainerLock = new(1, 1);
    private static PostgreSqlContainer? _sharedContainer;
    private static string? _sharedAdminConnectionString;

    public static async Task<TestDatabaseLease> CreateIsolatedDatabaseAsync(string prefix)
    {
        var configuredPostgres = Environment.GetEnvironmentVariable("TAMAM_TEST_POSTGRES_CS");
        if (OperatingSystem.IsWindows() && string.IsNullOrWhiteSpace(configuredPostgres))
        {
            var dbName = $"{prefix}_{Guid.NewGuid():N}";
            var connStr = $"Server=(localdb)\\mssqllocaldb;Database={dbName};Trusted_Connection=True;MultipleActiveResultSets=true";
            return new TestDatabaseLease("SqlServer", connStr, async () =>
            {
                try
                {
                    var options = BuildDbContextOptions("SqlServer", connStr);
                    await using var db = new WorkflowEngineDbContext(options);
                    await db.Database.EnsureDeletedAsync();
                }
                catch
                {
                    // Ignore cleanup errors if the database was never created
                }
            });
        }

        var adminConnectionString = await EnsurePostgresAdminConnectionStringAsync(configuredPostgres);
        var pgDbName = SanitizePostgresDbName($"tamam_{prefix}_{Guid.NewGuid():N}");

        await using (var adminConn = new NpgsqlConnection(adminConnectionString))
        {
            await adminConn.OpenAsync();
            await using var cmd = adminConn.CreateCommand();
            cmd.CommandText = $"""CREATE DATABASE "{pgDbName}";""";
            await cmd.ExecuteNonQueryAsync();
        }

        var dbBuilder = new NpgsqlConnectionStringBuilder(adminConnectionString)
        {
            Database = pgDbName
        };

        return new TestDatabaseLease("postgres", dbBuilder.ConnectionString, async () =>
        {
            try
            {
                NpgsqlConnection.ClearAllPools();
                await using var adminConn = new NpgsqlConnection(adminConnectionString);
                await adminConn.OpenAsync();
                await using var cmd = adminConn.CreateCommand();
                cmd.CommandText = $"""DROP DATABASE IF EXISTS "{pgDbName}" WITH (FORCE);""";
                await cmd.ExecuteNonQueryAsync();
            }
            catch
            {
                // Ignore cleanup errors during teardown
            }
        });
    }

    public static DbContextOptions<WorkflowEngineDbContext> BuildDbContextOptions(
        string provider,
        string connectionString)
    {
        var builder = new DbContextOptionsBuilder<WorkflowEngineDbContext>();
        var migrationsAssembly = typeof(WorkflowEngineDbContext).Assembly.FullName;

        if (string.Equals(provider, "postgres", StringComparison.OrdinalIgnoreCase))
        {
            builder.UseNpgsql(connectionString, npgsql => npgsql.MigrationsAssembly(migrationsAssembly));
        }
        else
        {
            builder.UseSqlServer(connectionString, sql => sql.MigrationsAssembly(migrationsAssembly));
        }

        return builder.Options;
    }

    private static async Task<string> EnsurePostgresAdminConnectionStringAsync(string? configuredPostgres)
    {
        if (!string.IsNullOrWhiteSpace(_sharedAdminConnectionString))
        {
            return _sharedAdminConnectionString;
        }

        await ContainerLock.WaitAsync();
        try
        {
            if (!string.IsNullOrWhiteSpace(_sharedAdminConnectionString))
            {
                return _sharedAdminConnectionString;
            }

            if (!string.IsNullOrWhiteSpace(configuredPostgres))
            {
                var builder = new NpgsqlConnectionStringBuilder(configuredPostgres)
                {
                    Database = "postgres"
                };
                _sharedAdminConnectionString = builder.ConnectionString;
                return _sharedAdminConnectionString;
            }

            _sharedContainer = new PostgreSqlBuilder()
                .WithImage("postgres:17-alpine")
                .WithDatabase("postgres")
                .WithUsername("postgres")
                .WithPassword("postgres")
                .Build();

            await _sharedContainer.StartAsync();

            var containerBuilder = new NpgsqlConnectionStringBuilder(_sharedContainer.GetConnectionString())
            {
                Database = "postgres"
            };
            _sharedAdminConnectionString = containerBuilder.ConnectionString;
            return _sharedAdminConnectionString;
        }
        finally
        {
            ContainerLock.Release();
        }
    }

    private static string SanitizePostgresDbName(string raw)
    {
        var cleaned = new string(raw
            .ToLowerInvariant()
            .Select(ch => char.IsLetterOrDigit(ch) || ch == '_' ? ch : '_')
            .ToArray());

        return cleaned.Length <= 63 ? cleaned : cleaned[..63];
    }
}

public sealed class TestDatabaseLease : IAsyncDisposable
{
    private readonly Func<Task> _cleanupAsync;
    private int _disposed;

    public string Provider { get; }
    public string ConnectionString { get; }

    internal TestDatabaseLease(string provider, string connectionString, Func<Task> cleanupAsync)
    {
        Provider = provider;
        ConnectionString = connectionString;
        _cleanupAsync = cleanupAsync;
    }

    public DbContextOptions<WorkflowEngineDbContext> CreateDbContextOptions() =>
        TestDatabaseHarness.BuildDbContextOptions(Provider, ConnectionString);

    public async ValueTask DisposeAsync()
    {
        if (Interlocked.Exchange(ref _disposed, 1) == 0)
        {
            await _cleanupAsync();
        }
    }
}
