using System.Security.Claims;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using WorkflowEngine.Api.Auth;
using WorkflowEngine.Application.Features.Packages.DTOs;
using WorkflowEngine.Application.Services;
using WorkflowEngine.Domain.Security;

namespace WorkflowEngine.Api.Endpoints;

public static class PackageEndpoints
{
    public static IEndpointRouteBuilder MapPackageEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/packages")
            .WithTags("Environment Packages")
            .RequireAuthorization(Permissions.WorkflowsWrite);

        group.MapPost("/export", async (
            ExportPackageRequest request,
            ClaimsPrincipal principal,
            IEnvironmentPackageService packageService,
            CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(request.WorkflowKey))
            {
                return Results.BadRequest(new { error = "workflowKey is required." });
            }

            try
            {
                string actorId = CurrentActor.Id(principal);
                var manifest = await packageService.ExportAsync(
                    request.WorkflowKey,
                    request.VersionNumber,
                    actorId,
                    ct);

                return Results.Ok(manifest);
            }
            catch (KeyNotFoundException ex)
            {
                return Results.NotFound(new { error = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        })
        .WithName("ExportEnvironmentPackage")
        .WithSummary("Exports a SHA-256 signed portable .tamam.json package with workflow, SmartForms, SmartObjects, and secret-free connection references.");

        group.MapPost("/import", async (
            ImportPackageRequest request,
            ClaimsPrincipal principal,
            IEnvironmentPackageService packageService,
            CancellationToken ct) =>
        {
            if (request.Manifest == null || request.Manifest.Payload == null)
            {
                return Results.BadRequest(new { error = "manifest payload is required." });
            }

            try
            {
                string actorId = CurrentActor.Id(principal);
                var report = await packageService.ImportAsync(
                    request.Manifest,
                    request.DryRun,
                    actorId,
                    ct);

                return Results.Ok(report);
            }
            catch (InvalidOperationException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        })
        .WithName("ImportEnvironmentPackage")
        .WithSummary("Validates SHA-256 integrity, previews dry-run impact, or atomically imports a .tamam.json package as immutable drafts.");

        return app;
    }
}
