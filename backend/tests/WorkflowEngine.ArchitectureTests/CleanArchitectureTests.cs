using System.Reflection;
using FluentAssertions;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using NetArchTest.Rules;
using WorkflowEngine.Application.Common.Interfaces;
using WorkflowEngine.Domain.Entities;
using WorkflowEngine.Infrastructure.Persistence;
using Xunit;

namespace WorkflowEngine.ArchitectureTests;

/// <summary>
/// Automated Clean Architecture &amp; layering governance enforced via NetArchTest
/// before build, test, and deployment.
/// </summary>
public class CleanArchitectureTests
{
    private static readonly Assembly DomainAssembly = typeof(WorkflowDefinition).Assembly;
    private static readonly Assembly ApplicationAssembly = typeof(ISecretProtector).Assembly;
    private static readonly Assembly InfrastructureAssembly = typeof(WorkflowEngineDbContext).Assembly;
    private static readonly Assembly ApiAssembly = typeof(Program).Assembly;

    private const string DomainNamespace = "WorkflowEngine.Domain";
    private const string ApplicationNamespace = "WorkflowEngine.Application";
    private const string InfrastructureNamespace = "WorkflowEngine.Infrastructure";
    private const string ApiNamespace = "WorkflowEngine.Api";

    [Fact]
    public void Domain_ShouldNotDependOn_OuterLayersOrFrameworks()
    {
        var result = Types.InAssembly(DomainAssembly)
            .ShouldNot()
            .HaveDependencyOnAny(
                ApplicationNamespace,
                InfrastructureNamespace,
                ApiNamespace,
                "Microsoft.EntityFrameworkCore",
                "Microsoft.AspNetCore",
                "Npgsql",
                "Wolverine")
            .GetResult();

        result.IsSuccessful.Should().BeTrue(
            FormatViolations("Domain must remain framework- and outer-layer-agnostic", result));
    }

    [Fact]
    public void Application_ShouldNotDependOn_InfrastructureApiOrEfCore()
    {
        var result = Types.InAssembly(ApplicationAssembly)
            .ShouldNot()
            .HaveDependencyOnAny(
                InfrastructureNamespace,
                ApiNamespace,
                "Microsoft.EntityFrameworkCore",
                "Npgsql",
                "Microsoft.Data.SqlClient")
            .GetResult();

        result.IsSuccessful.Should().BeTrue(
            FormatViolations("Application must depend only on Domain and abstractions (ADR-002)", result));
    }

    [Fact]
    public void Infrastructure_ShouldNotDependOn_Api()
    {
        var result = Types.InAssembly(InfrastructureAssembly)
            .ShouldNot()
            .HaveDependencyOn(ApiNamespace)
            .GetResult();

        result.IsSuccessful.Should().BeTrue(
            FormatViolations("Infrastructure must not depend on the Presentation/Api layer", result));
    }

    [Fact]
    public void ApiEndpoints_ShouldNotDirectlyDependOn_WorkflowEngineDbContext()
    {
        var result = Types.InAssembly(ApiAssembly)
            .That()
            .ResideInNamespaceStartingWith($"{ApiNamespace}.Endpoints")
            .ShouldNot()
            .HaveDependencyOn(typeof(WorkflowEngineDbContext).FullName!)
            .GetResult();

        result.IsSuccessful.Should().BeTrue(
            FormatViolations("API Endpoints must route through Wolverine CQRS / repositories, not WorkflowEngineDbContext directly", result));
    }

    [Fact]
    public void DomainRepositoryContracts_ShouldBeInterfacesEndingWithRepository()
    {
        var allInterfacesResult = Types.InAssembly(DomainAssembly)
            .That()
            .ResideInNamespace($"{DomainNamespace}.Repositories")
            .Should()
            .BeInterfaces()
            .And()
            .HaveNameStartingWith("I")
            .GetResult();

        allInterfacesResult.IsSuccessful.Should().BeTrue(
            FormatViolations("Domain.Repositories must contain only I* interfaces", allInterfacesResult));

        var repoNamingResult = Types.InAssembly(DomainAssembly)
            .That()
            .ResideInNamespace($"{DomainNamespace}.Repositories")
            .And()
            .DoNotHaveName("IUnitOfWork")
            .Should()
            .HaveNameEndingWith("Repository")
            .GetResult();

        repoNamingResult.IsSuccessful.Should().BeTrue(
            FormatViolations("Domain.Repositories contracts (other than IUnitOfWork) must end with 'Repository'", repoNamingResult));
    }

    [Fact]
    public void FluentValidators_ShouldResideInApplicationAndEndWithValidator()
    {
        var result = Types.InAssembly(ApplicationAssembly)
            .That()
            .Inherit(typeof(AbstractValidator<>))
            .Should()
            .HaveNameEndingWith("Validator")
            .GetResult();

        result.IsSuccessful.Should().BeTrue(
            FormatViolations("All FluentValidation AbstractValidator types must end with 'Validator'", result));
    }

    [Fact]
    public void EfCoreEntityConfigurations_ShouldResideInPersistenceConfigurations()
    {
        var result = Types.InAssembly(InfrastructureAssembly)
            .That()
            .ImplementInterface(typeof(IEntityTypeConfiguration<>))
            .Should()
            .ResideInNamespace($"{InfrastructureNamespace}.Persistence.Configurations")
            .And()
            .HaveNameEndingWith("Configuration")
            .GetResult();

        result.IsSuccessful.Should().BeTrue(
            FormatViolations("EF Core IEntityTypeConfiguration classes must live in Persistence.Configurations and end with 'Configuration'", result));
    }

    private static string FormatViolations(string rule, TestResult result)
    {
        var offending = result.FailingTypeNames is { Count: > 0 }
            ? string.Join(", ", result.FailingTypeNames)
            : "none";
        return $"{rule}. Violating types: [{offending}]";
    }
}
