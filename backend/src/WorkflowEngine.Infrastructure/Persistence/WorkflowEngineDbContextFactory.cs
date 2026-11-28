using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;

namespace WorkflowEngine.Infrastructure.Persistence;

/// <summary>
/// Design-time factory for standard EF Core CLI migrations tooling.
/// Reads appsettings.json, appsettings.{Environment}.json, and environment variables
/// so <c>dotnet ef database update</c> honors the configured provider (PostgreSQL or SQL Server).
/// </summary>
public class WorkflowEngineDbContextFactory : IDesignTimeDbContextFactory<WorkflowEngineDbContext>
{
    public WorkflowEngineDbContext CreateDbContext(string[] args)
    {
        var environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT")
            ?? Environment.GetEnvironmentVariable("DOTNET_ENVIRONMENT")
            ?? "Development";

        var basePath = ResolveApiProjectDirectory();

        var configuration = new ConfigurationBuilder()
            .SetBasePath(basePath)
            .AddJsonFile("appsettings.json", optional: true)
            .AddJsonFile($"appsettings.{environment}.json", optional: true)
            .AddEnvironmentVariables()
            .Build();

        var provider = (configuration["Database:Provider"] ?? "SqlServer").Trim().ToLowerInvariant();
        var connectionString = configuration["Database:ConnectionString"]
            ?? configuration.GetConnectionString("DefaultConnection")
            ?? "Server=(localdb)\\mssqllocaldb;Database=WorkflowEngineDb;Trusted_Connection=True;MultipleActiveResultSets=true";

        var optionsBuilder = new DbContextOptionsBuilder<WorkflowEngineDbContext>();
        optionsBuilder.ConfigureWarnings(w => w.Ignore(RelationalEventId.PendingModelChangesWarning));

        switch (provider)
        {
            case "postgres":
            case "postgresql":
            case "npgsql":
                optionsBuilder.UseNpgsql(connectionString, b =>
                {
                    b.MigrationsAssembly(typeof(WorkflowEngineDbContext).Assembly.FullName);
                });
                break;

            case "sqlserver":
            case "mssql":
                optionsBuilder.UseSqlServer(connectionString, b =>
                {
                    b.MigrationsAssembly(typeof(WorkflowEngineDbContext).Assembly.FullName);
                });
                break;

            default:
                throw new InvalidOperationException(
                    $"Unsupported database provider '{provider}'. Supported providers are 'PostgreSql' (or 'postgres') and 'SqlServer'.");
        }

        return new WorkflowEngineDbContext(optionsBuilder.Options);
    }

    private static string ResolveApiProjectDirectory()
    {
        var current = Directory.GetCurrentDirectory();
        var candidates = new[]
        {
            current,
            Path.Combine(current, "backend", "src", "WorkflowEngine.Api"),
            Path.Combine(current, "..", "WorkflowEngine.Api")
        };

        foreach (var candidate in candidates)
        {
            if (File.Exists(Path.Combine(candidate, "appsettings.json")))
            {
                return Path.GetFullPath(candidate);
            }
        }

        return current;
    }
}
