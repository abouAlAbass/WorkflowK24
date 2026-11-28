using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using WorkflowEngine.Infrastructure;
using WorkflowEngine.Infrastructure.Persistence;
using Xunit;

namespace WorkflowEngine.Infrastructure.IntegrationTests.Persistence;

public class MultiProviderConfigurationTests
{
    [Theory]
    [InlineData("SqlServer")]
    [InlineData("sqlserver")]
    [InlineData("MSSQL")]
    public void AddInfrastructure_WithSqlServerProvider_ConfiguresSuccessfully(string providerName)
    {
        // Arrange
        var services = new ServiceCollection();
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Database:Provider"] = providerName,
                ["Database:ConnectionString"] = "Server=(localdb)\\mssqllocaldb;Database=TestDb;Trusted_Connection=True;"
            })
            .Build();

        // Act
        services.AddInfrastructure(config);
        using var provider = services.BuildServiceProvider();
        using var scope = provider.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<WorkflowEngineDbContext>();

        // Assert
        dbContext.Database.IsSqlServer().Should().BeTrue();
    }

    [Theory]
    [InlineData("PostgreSql")]
    [InlineData("postgres")]
    [InlineData("POSTGRES")]
    [InlineData("npgsql")]
    public void AddInfrastructure_WithPostgreSqlProvider_ConfiguresSuccessfully(string providerName)
    {
        // Arrange
        var services = new ServiceCollection();
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Database:Provider"] = providerName,
                ["Database:ConnectionString"] = "Host=localhost;Database=testdb;Username=postgres;Password=postgres"
            })
            .Build();

        // Act
        services.AddInfrastructure(config);
        using var provider = services.BuildServiceProvider();
        using var scope = provider.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<WorkflowEngineDbContext>();

        // Assert
        dbContext.Database.IsNpgsql().Should().BeTrue();
    }

    [Fact]
    public void AddInfrastructure_WithInvalidProvider_ThrowsInvalidOperationException()
    {
        // Arrange
        var services = new ServiceCollection();
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Database:Provider"] = "Oracle",
                ["Database:ConnectionString"] = "Data Source=test;"
            })
            .Build();

        // Act
        Action act = () => services.AddInfrastructure(config);

        // Assert
        act.Should().Throw<InvalidOperationException>()
            .WithMessage("*Unsupported database provider 'Oracle'*");
    }
}
