using FluentValidation;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Wolverine;
using WorkflowEngine.Application.Common.Exceptions;
using WorkflowEngine.Application.Features.Definitions.Commands;
using WorkflowEngine.Application.Features.Definitions.DTOs;
using WorkflowEngine.Application.Features.Definitions.Queries;

namespace WorkflowEngine.Api.Endpoints;

public static class DefinitionEndpoints
{
    public static IEndpointRouteBuilder MapDefinitionEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/definitions")
            .WithTags("Definitions")
            .RequireAuthorization();

        group.MapPost("/", async (
            CreateWorkflowDefinitionCommand command,
            IValidator<CreateWorkflowDefinitionCommand> validator,
            IMessageBus bus,
            CancellationToken ct) =>
        {
            var validationResult = await validator.ValidateAsync(command, ct);
            if (!validationResult.IsValid)
            {
                return Results.ValidationProblem(validationResult.ToDictionary());
            }

            try
            {
                var result = await bus.InvokeAsync<WorkflowDefinitionCreatedResult>(command, ct);
                return Results.Created($"/api/definitions/{result.WorkflowKey}", result);
            }
            catch (WorkflowContractValidationException ex)
            {
                return Results.UnprocessableEntity(new
                {
                    code = ex.ErrorCode,
                    message = ex.Message,
                    errors = ex.Errors
                });
            }
        })
        .RequireAuthorization("workflows.write")
        .WithName("CreateWorkflowDefinition")
        .WithSummary("Saves a workflow definition and publishes a new graph version.");

        group.MapGet("/", async (IMessageBus bus, CancellationToken ct) =>
        {
            var definitions = await bus.InvokeAsync<IReadOnlyList<WorkflowDefinitionSummaryDto>>(
                new GetWorkflowDefinitionsQuery(), ct);

            return Results.Ok(definitions);
        })
        .WithName("GetWorkflowDefinitions")
        .WithSummary("Returns all registered workflow definitions with their active graph versions.");

        group.MapGet("/{key}", async (string key, IMessageBus bus, CancellationToken ct) =>
        {
            var definition = await bus.InvokeAsync<WorkflowDefinitionSummaryDto?>(
                new GetWorkflowDefinitionByKeyQuery(key), ct);

            return definition != null ? Results.Ok(definition) : Results.NotFound();
        })
        .WithName("GetWorkflowDefinitionByKey")
        .WithSummary("Retrieves a workflow definition and active graph by its unique key.");

        group.MapGet("/{key}/versions", async (string key, IMessageBus bus, CancellationToken ct) =>
        {
            var versions = await bus.InvokeAsync<IReadOnlyList<WorkflowVersionDto>?>(
                new GetWorkflowDefinitionVersionsQuery(key), ct);

            return versions != null ? Results.Ok(versions) : Results.NotFound();
        })
        .WithName("GetWorkflowDefinitionVersions")
        .WithSummary("Lists all immutable published versions (active + legacy schemas) for a workflow definition.");

        group.MapDelete("/{key}", async (string key, IMessageBus bus, CancellationToken ct) =>
        {
            var deleted = await bus.InvokeAsync<bool>(
                new DeleteWorkflowDefinitionCommand(key), ct);

            return deleted ? Results.NoContent() : Results.NotFound();
        })
        .RequireAuthorization("workflows.write")
        .WithName("DeleteWorkflowDefinition")
        .WithSummary("Deletes a workflow definition, its versions, and associated instances.");

        group.MapPost("/{key}/webhook-secret/rotate", async (string key, IMessageBus bus, CancellationToken ct) =>
        {
            var rotated = await bus.InvokeAsync<WebhookSecretRotatedResult?>(
                new RotateWebhookSecretCommand(key), ct);

            return rotated != null ? Results.Ok(rotated) : Results.NotFound();
        })
        .RequireAuthorization("workflows.write")
        .WithName("RotateWorkflowWebhookSecret")
        .WithSummary("Generates or rotates the HMAC-SHA256 webhook secret for a workflow definition and returns it once.");

        return app;
    }
}
