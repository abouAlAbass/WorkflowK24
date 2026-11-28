namespace WorkflowEngine.Application.Features.Packages.DTOs;

public record ExportPackageRequest(string WorkflowKey, int? VersionNumber = null);

public record ImportPackageRequest(EnvironmentPackageManifest Manifest, bool DryRun = true);

public record EnvironmentPackageManifest(
    string Sha256,
    PackageManifestPayload Payload);

public record PackageManifestPayload(
    string SchemaVersion,
    DateTime ExportedAtUtc,
    string ExportedBy,
    PackageWorkflowItem Workflow,
    List<PackageSmartFormItem> Forms,
    List<PackageSmartObjectItem> SmartObjects,
    List<PackageConnectionRef> Connections);

public record PackageWorkflowItem(
    string WorkflowKey,
    string Name,
    string? Description,
    string Category,
    int VersionNumber,
    string GraphJson,
    string? Changelog,
    string? TriggerConfigJson,
    string? CronExpression);

public record PackageSmartFormItem(
    string Id,
    string Name,
    string Title,
    string Description,
    string Category,
    string? LinkedSmartObjectId,
    string? LinkedWorkflowKey,
    int VersionNumber,
    string Status,
    string FieldsJson,
    string RulesJson);

public record PackageSmartObjectItem(
    string Id,
    string Name,
    int Version,
    string DisplayName,
    string Description,
    string Category,
    string FieldsJson,
    string MethodsJson,
    string? SourceConnectionId,
    string? SourceEntityName,
    string? PrimaryKeyField);

/// <summary>
/// Strictly secret-free reference to an external connection required by the packaged solution.
/// </summary>
public record PackageConnectionRef(
    string Id,
    string Name,
    string ServiceType,
    string AuthMode);

public record PackageImportReport(
    bool DryRun,
    bool Applied,
    string WorkflowKey,
    int? ImportedWorkflowVersionNumber,
    List<string> WorkflowsToCreate,
    List<string> WorkflowsToUpdate,
    List<string> FormsToCreate,
    List<string> FormsToUpdate,
    List<string> SmartObjectsToCreate,
    List<string> SmartObjectsToUpdate,
    List<PackageConnectionRef> MissingConnections,
    List<string> CreatedConnectionPlaceholders);
