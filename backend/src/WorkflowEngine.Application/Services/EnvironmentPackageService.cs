using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using WorkflowEngine.Application.Common.Interfaces;
using WorkflowEngine.Application.Features.Packages.DTOs;
using WorkflowEngine.Domain.Entities;
using WorkflowEngine.Domain.Enums;
using WorkflowEngine.Domain.Repositories;

namespace WorkflowEngine.Application.Services;

public interface IEnvironmentPackageService
{
    Task<EnvironmentPackageManifest> ExportAsync(
        string workflowKey,
        int? versionNumber,
        string actorId,
        CancellationToken ct = default);

    Task<PackageImportReport> ImportAsync(
        EnvironmentPackageManifest manifest,
        bool dryRun,
        string actorId,
        CancellationToken ct = default);
}

public class EnvironmentPackageService : IEnvironmentPackageService
{
    private static readonly JsonSerializerOptions CanonicalJsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = false
    };

    private readonly IWorkflowDefinitionRepository _definitionRepository;
    private readonly ISmartFormRepository _smartFormRepository;
    private readonly ISmartObjectRepository _smartObjectRepository;
    private readonly IConnectionRepository _connectionRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IAuditService _auditService;

    public EnvironmentPackageService(
        IWorkflowDefinitionRepository definitionRepository,
        ISmartFormRepository smartFormRepository,
        ISmartObjectRepository smartObjectRepository,
        IConnectionRepository connectionRepository,
        IUnitOfWork unitOfWork,
        IAuditService auditService)
    {
        _definitionRepository = definitionRepository;
        _smartFormRepository = smartFormRepository;
        _smartObjectRepository = smartObjectRepository;
        _connectionRepository = connectionRepository;
        _unitOfWork = unitOfWork;
        _auditService = auditService;
    }

    public async Task<EnvironmentPackageManifest> ExportAsync(
        string workflowKey,
        int? versionNumber,
        string actorId,
        CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(workflowKey))
        {
            throw new ArgumentException("WorkflowKey is required.", nameof(workflowKey));
        }

        var definition = await _definitionRepository.GetByKeyWithVersionsAsync(workflowKey.Trim(), ct)
            ?? throw new KeyNotFoundException($"Workflow definition '{workflowKey}' was not found.");

        WorkflowVersion? selectedVersion = versionNumber.HasValue
            ? definition.Versions.FirstOrDefault(v => v.VersionNumber == versionNumber.Value)
            : definition.Versions.FirstOrDefault(v => v.IsActive)
              ?? definition.Versions.OrderByDescending(v => v.VersionNumber).FirstOrDefault();

        if (selectedVersion == null)
        {
            throw new KeyNotFoundException(versionNumber.HasValue
                ? $"Workflow '{workflowKey}' version {versionNumber.Value} was not found."
                : $"Workflow '{workflowKey}' has no version to export.");
        }

        // 1. Scan GraphJson for referenced SmartForms, SmartObjects, and Connections
        var formIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var smartObjectRefs = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var connectionRefs = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        ExtractGraphDependencies(selectedVersion.GraphJson, formIds, smartObjectRefs, connectionRefs);

        // 2. Collect SmartForms referenced by nodes or explicitly linked to this workflow
        var allForms = await _smartFormRepository.GetAllAsync(ct);
        var formsToExport = new Dictionary<string, SmartFormEntity>(StringComparer.OrdinalIgnoreCase);

        foreach (var form in allForms)
        {
            if (formIds.Contains(form.Id) ||
                string.Equals(form.LinkedWorkflowKey, definition.WorkflowKey, StringComparison.OrdinalIgnoreCase))
            {
                formsToExport[form.Id] = form;
            }
        }

        var exportedForms = new List<PackageSmartFormItem>();
        foreach (var form in formsToExport.Values.OrderBy(f => f.Id, StringComparer.Ordinal))
        {
            var version = form.GetActivePublishedVersion() ?? form.GetLatestVersion();
            string fieldsJson = version?.FieldsJson ?? form.FieldsJson;
            string rulesJson = version?.RulesJson ?? form.RulesJson;

            if (!string.IsNullOrWhiteSpace(form.LinkedSmartObjectId))
            {
                smartObjectRefs.Add(form.LinkedSmartObjectId);
            }

            ExtractSmartObjectRefsFromFormFields(fieldsJson, smartObjectRefs);

            exportedForms.Add(new PackageSmartFormItem(
                Id: form.Id,
                Name: form.Name,
                Title: form.Title,
                Description: form.Description,
                Category: form.Category,
                LinkedSmartObjectId: form.LinkedSmartObjectId,
                LinkedWorkflowKey: form.LinkedWorkflowKey,
                VersionNumber: version?.VersionNumber ?? form.LatestVersionNumber,
                Status: version?.Status.ToString() ?? form.Status,
                FieldsJson: fieldsJson,
                RulesJson: rulesJson));
        }

        // 3. Collect SmartObjects referenced by nodes or forms
        var allSmartObjects = await _smartObjectRepository.GetAllAsync(ct);
        var exportedSmartObjectsMap = new Dictionary<string, SmartObjectEntity>(StringComparer.OrdinalIgnoreCase);

        foreach (var rawRef in smartObjectRefs)
        {
            var resolved = ResolveSmartObject(rawRef, allSmartObjects);
            if (resolved != null)
            {
                exportedSmartObjectsMap[resolved.Id] = resolved;
            }
        }

        var exportedSmartObjects = new List<PackageSmartObjectItem>();
        foreach (var so in exportedSmartObjectsMap.Values.OrderBy(s => s.Name, StringComparer.Ordinal).ThenBy(s => s.Version))
        {
            if (!string.IsNullOrWhiteSpace(so.SourceConnectionId))
            {
                connectionRefs.Add(so.SourceConnectionId);
            }

            ExtractConnectionRefsFromMethods(so.MethodsJson, connectionRefs);

            exportedSmartObjects.Add(new PackageSmartObjectItem(
                Id: so.Id,
                Name: so.Name,
                Version: so.Version,
                DisplayName: so.DisplayName,
                Description: so.Description,
                Category: so.Category,
                FieldsJson: so.FieldsJson,
                MethodsJson: so.MethodsJson,
                SourceConnectionId: so.SourceConnectionId,
                SourceEntityName: so.SourceEntityName,
                PrimaryKeyField: so.PrimaryKeyField));
        }

        // 4. Collect Connection references — STRICTLY ZERO SECRETS (only id, name, serviceType, authMode)
        var allConnections = await _connectionRepository.GetAllAsync(ct);
        var exportedConnectionsMap = new Dictionary<string, PackageConnectionRef>(StringComparer.OrdinalIgnoreCase);

        foreach (var connRef in connectionRefs)
        {
            var conn = allConnections.FirstOrDefault(c =>
                string.Equals(c.Id, connRef, StringComparison.OrdinalIgnoreCase) ||
                string.Equals(c.Name, connRef, StringComparison.OrdinalIgnoreCase));

            if (conn != null)
            {
                exportedConnectionsMap[conn.Id] = new PackageConnectionRef(
                    Id: conn.Id,
                    Name: conn.Name,
                    ServiceType: conn.ServiceType,
                    AuthMode: conn.AuthMode);
            }
            else
            {
                exportedConnectionsMap[connRef] = new PackageConnectionRef(
                    Id: connRef,
                    Name: connRef,
                    ServiceType: "rest",
                    AuthMode: "static");
            }
        }

        var payload = new PackageManifestPayload(
            SchemaVersion: "1.0",
            ExportedAtUtc: DateTime.UtcNow,
            ExportedBy: actorId,
            Workflow: new PackageWorkflowItem(
                WorkflowKey: definition.WorkflowKey,
                Name: definition.Name,
                Description: definition.Description,
                Category: definition.Category,
                VersionNumber: selectedVersion.VersionNumber,
                GraphJson: selectedVersion.GraphJson,
                Changelog: selectedVersion.Changelog,
                TriggerConfigJson: definition.TriggerConfigJson,
                CronExpression: definition.CronExpression),
            Forms: exportedForms,
            SmartObjects: exportedSmartObjects,
            Connections: exportedConnectionsMap.Values.OrderBy(c => c.Name, StringComparer.Ordinal).ToList());

        string sha256 = ComputeSha256(payload);

        await _auditService.RecordAsync(
            SecurityAuditEventType.PackageExported,
            actorId,
            "WorkflowPackage",
            definition.WorkflowKey,
            new Dictionary<string, object?>
            {
                ["versionNumber"] = selectedVersion.VersionNumber,
                ["formsCount"] = exportedForms.Count,
                ["smartObjectsCount"] = exportedSmartObjects.Count,
                ["connectionsCount"] = exportedConnectionsMap.Count,
                ["sha256"] = sha256
            },
            ct);

        return new EnvironmentPackageManifest(sha256, payload);
    }

    public async Task<PackageImportReport> ImportAsync(
        EnvironmentPackageManifest manifest,
        bool dryRun,
        string actorId,
        CancellationToken ct = default)
    {
        if (manifest == null || manifest.Payload == null || manifest.Payload.Workflow == null)
        {
            throw new ArgumentException("Package manifest and workflow payload are required.", nameof(manifest));
        }

        if (!VerifySha256(manifest))
        {
            throw new InvalidOperationException("Package integrity check failed: SHA-256 digest does not match manifest payload.");
        }

        var payload = manifest.Payload;
        var workflowsToCreate = new List<string>();
        var workflowsToUpdate = new List<string>();
        var formsToCreate = new List<string>();
        var formsToUpdate = new List<string>();
        var smartObjectsToCreate = new List<string>();
        var smartObjectsToUpdate = new List<string>();
        var missingConnections = new List<PackageConnectionRef>();

        var existingWorkflow = await _definitionRepository.GetByKeyWithVersionsAsync(payload.Workflow.WorkflowKey, ct);
        if (existingWorkflow == null)
        {
            workflowsToCreate.Add(payload.Workflow.WorkflowKey);
        }
        else
        {
            workflowsToUpdate.Add(payload.Workflow.WorkflowKey);
        }

        foreach (var form in payload.Forms ?? new List<PackageSmartFormItem>())
        {
            var existingForm = await _smartFormRepository.GetByIdAsync(form.Id, ct);
            if (existingForm == null)
            {
                formsToCreate.Add(form.Id);
            }
            else
            {
                formsToUpdate.Add(form.Id);
            }
        }

        foreach (var so in payload.SmartObjects ?? new List<PackageSmartObjectItem>())
        {
            var latestVersion = await _smartObjectRepository.GetLatestVersionNumberAsync(so.Name, ct);
            if (latestVersion == 0)
            {
                smartObjectsToCreate.Add($"{so.Name}@1");
            }
            else
            {
                smartObjectsToUpdate.Add($"{so.Name}@{latestVersion + 1}");
            }
        }

        foreach (var conn in payload.Connections ?? new List<PackageConnectionRef>())
        {
            var existingById = await _connectionRepository.GetByIdOrNameAsync(conn.Id, ct);
            var existingByName = existingById ?? await _connectionRepository.GetByIdOrNameAsync(conn.Name, ct);
            if (existingByName == null)
            {
                missingConnections.Add(conn);
            }
        }

        if (dryRun)
        {
            return new PackageImportReport(
                DryRun: true,
                Applied: false,
                WorkflowKey: payload.Workflow.WorkflowKey,
                ImportedWorkflowVersionNumber: null,
                WorkflowsToCreate: workflowsToCreate,
                WorkflowsToUpdate: workflowsToUpdate,
                FormsToCreate: formsToCreate,
                FormsToUpdate: formsToUpdate,
                SmartObjectsToCreate: smartObjectsToCreate,
                SmartObjectsToUpdate: smartObjectsToUpdate,
                MissingConnections: missingConnections,
                CreatedConnectionPlaceholders: new List<string>());
        }

        var (importedVersionNumber, createdPlaceholders) = await _unitOfWork.ExecuteInTransactionAsync(async innerCt =>
        {
            var placeholders = new List<string>();

            // 1. Create placeholder connections for any missing dependency (HealthStatus = "Unknown", zero secrets)
            foreach (var connRef in payload.Connections ?? new List<PackageConnectionRef>())
            {
                var existing = await _connectionRepository.GetByIdOrNameAsync(connRef.Id, innerCt)
                    ?? await _connectionRepository.GetByIdOrNameAsync(connRef.Name, innerCt);

                if (existing == null)
                {
                    string safeServiceType = Connection.AllowedServiceTypes.Contains(connRef.ServiceType)
                        ? connRef.ServiceType
                        : "rest";
                    string safeAuthMode = Connection.AllowedAuthModes.Contains(connRef.AuthMode)
                        ? connRef.AuthMode
                        : "static";
                    string placeholderBaseUrl = string.Equals(safeServiceType, "rest", StringComparison.OrdinalIgnoreCase)
                        ? "https://placeholder.invalid"
                        : string.Empty;

                    var placeholder = new Connection(
                        id: connRef.Id,
                        name: connRef.Name,
                        baseUrl: placeholderBaseUrl,
                        authType: "none",
                        secretRef: null,
                        allowedHostsJson: "[]",
                        defaultHeadersJson: null,
                        createdBy: actorId,
                        serviceType: safeServiceType,
                        authMode: safeAuthMode,
                        secretSource: "internal_encrypted");

                    _connectionRepository.Add(placeholder);
                    placeholders.Add(placeholder.Id);
                }
            }

            await _unitOfWork.SaveChangesAsync(innerCt);

            // 2. Import SmartObjects as Draft versions (never overwriting an existing Published version)
            foreach (var so in payload.SmartObjects ?? new List<PackageSmartObjectItem>())
            {
                int latestVersion = await _smartObjectRepository.GetLatestVersionNumberAsync(so.Name, innerCt);
                int targetVersion = latestVersion + 1;
                string targetId = latestVersion == 0 && (await _smartObjectRepository.GetByIdAsync(so.Id, innerCt)) == null
                    ? so.Id
                    : $"so-{Guid.NewGuid():N}";

                var draftSmartObject = new SmartObjectEntity(
                    id: targetId,
                    name: so.Name,
                    displayName: so.DisplayName,
                    description: so.Description,
                    category: so.Category,
                    fieldsJson: so.FieldsJson,
                    recordsCount: 0,
                    version: targetVersion,
                    status: SmartObjectStatus.Draft,
                    methodsJson: so.MethodsJson,
                    publishedBy: null,
                    sourceConnectionId: so.SourceConnectionId,
                    sourceEntityName: so.SourceEntityName,
                    primaryKeyField: so.PrimaryKeyField);

                await _smartObjectRepository.AddAsync(draftSmartObject, innerCt);
            }

            // 3. Import SmartForms as Draft versions (never mutating existing Published versions)
            foreach (var form in payload.Forms ?? new List<PackageSmartFormItem>())
            {
                var existingForm = await _smartFormRepository.GetByIdAsync(form.Id, innerCt);
                if (existingForm == null)
                {
                    var newForm = new SmartFormEntity(
                        id: form.Id,
                        name: form.Name,
                        title: form.Title,
                        description: form.Description,
                        category: form.Category,
                        fieldsJson: form.FieldsJson,
                        linkedSmartObjectId: form.LinkedSmartObjectId,
                        linkedWorkflowKey: form.LinkedWorkflowKey,
                        status: "Draft",
                        publishImmediately: false,
                        publishedBy: null,
                        rulesJson: form.RulesJson);

                    await _smartFormRepository.AddAsync(newForm, innerCt);
                }
                else
                {
                    // UpdateDraft automatically creates a new Draft version if the latest version is Published
                    existingForm.UpdateDraft(
                        title: form.Title,
                        description: form.Description,
                        category: form.Category,
                        fieldsJson: form.FieldsJson,
                        linkedSmartObjectId: form.LinkedSmartObjectId,
                        linkedWorkflowKey: form.LinkedWorkflowKey,
                        rulesJson: form.RulesJson);

                    await _smartFormRepository.UpdateAsync(existingForm, innerCt);
                }
            }

            // 4. Import Workflow as an immutable Draft (inactive) version so existing active/published version is never overwritten
            var wf = payload.Workflow;
            var definition = await _definitionRepository.GetByKeyWithVersionsAsync(wf.WorkflowKey, innerCt);
            WorkflowVersion addedVersion;

            if (definition == null)
            {
                definition = new WorkflowDefinition(
                    workflowKey: wf.WorkflowKey,
                    name: wf.Name,
                    createdBy: actorId,
                    description: wf.Description,
                    category: wf.Category);

                definition.UpdateTriggerConfig(wf.TriggerConfigJson, wf.CronExpression);
                addedVersion = definition.AddVersion(
                    graphJson: wf.GraphJson,
                    publishedBy: actorId,
                    changelog: $"Imported Draft from package (source v{wf.VersionNumber})",
                    setActive: false);

                _definitionRepository.Add(definition);
            }
            else
            {
                addedVersion = definition.AddVersion(
                    graphJson: wf.GraphJson,
                    publishedBy: actorId,
                    changelog: $"Imported Draft from package (source v{wf.VersionNumber})",
                    setActive: false);

                _definitionRepository.Update(definition);
            }

            await _unitOfWork.SaveChangesAsync(innerCt);

            // 5. Record Security Audit Event
            await _auditService.RecordAsync(
                SecurityAuditEventType.PackageImported,
                actorId,
                "WorkflowPackage",
                wf.WorkflowKey,
                new Dictionary<string, object?>
                {
                    ["importedVersionNumber"] = addedVersion.VersionNumber,
                    ["formsCount"] = payload.Forms?.Count ?? 0,
                    ["smartObjectsCount"] = payload.SmartObjects?.Count ?? 0,
                    ["createdPlaceholders"] = placeholders.Count,
                    ["sha256"] = manifest.Sha256
                },
                innerCt);

            return (addedVersion.VersionNumber, placeholders);
        }, ct);

        return new PackageImportReport(
            DryRun: false,
            Applied: true,
            WorkflowKey: payload.Workflow.WorkflowKey,
            ImportedWorkflowVersionNumber: importedVersionNumber,
            WorkflowsToCreate: workflowsToCreate,
            WorkflowsToUpdate: workflowsToUpdate,
            FormsToCreate: formsToCreate,
            FormsToUpdate: formsToUpdate,
            SmartObjectsToCreate: smartObjectsToCreate,
            SmartObjectsToUpdate: smartObjectsToUpdate,
            MissingConnections: missingConnections,
            CreatedConnectionPlaceholders: createdPlaceholders);
    }

    public static string ComputeSha256(PackageManifestPayload payload)
    {
        string canonicalJson = JsonSerializer.Serialize(payload, CanonicalJsonOptions);
        byte[] hashBytes = SHA256.HashData(Encoding.UTF8.GetBytes(canonicalJson));
        return Convert.ToHexString(hashBytes).ToLowerInvariant();
    }

    public static bool VerifySha256(EnvironmentPackageManifest manifest)
    {
        if (string.IsNullOrWhiteSpace(manifest.Sha256) || manifest.Payload == null)
        {
            return false;
        }

        string expected = ComputeSha256(manifest.Payload);
        byte[] expectedBytes = Encoding.ASCII.GetBytes(expected);
        byte[] actualBytes = Encoding.ASCII.GetBytes(manifest.Sha256.Trim().ToLowerInvariant());

        return expectedBytes.Length == actualBytes.Length &&
               CryptographicOperations.FixedTimeEquals(expectedBytes, actualBytes);
    }

    private static void ExtractGraphDependencies(
        string? graphJson,
        HashSet<string> formIds,
        HashSet<string> smartObjectRefs,
        HashSet<string> connectionRefs)
    {
        if (string.IsNullOrWhiteSpace(graphJson)) return;

        try
        {
            using var doc = JsonDocument.Parse(graphJson);
            if (doc.RootElement.TryGetProperty("nodes", out var nodesEl) && nodesEl.ValueKind == JsonValueKind.Array)
            {
                ScanNodesArray(nodesEl, formIds, smartObjectRefs, connectionRefs);
            }
        }
        catch
        {
            // Ignore malformed JSON gracefully
        }
    }

    private static void ScanNodesArray(
        JsonElement nodesArray,
        HashSet<string> formIds,
        HashSet<string> smartObjectRefs,
        HashSet<string> connectionRefs)
    {
        foreach (var node in nodesArray.EnumerateArray())
        {
            if (!node.TryGetProperty("data", out var data) || data.ValueKind != JsonValueKind.Object)
            {
                continue;
            }

            TryAddStringProp(data, "formId", formIds);
            TryAddStringProp(data, "smartFormId", formIds);

            if (data.TryGetProperty("triggerData", out var triggerData) && triggerData.ValueKind == JsonValueKind.Object)
            {
                TryAddStringProp(triggerData, "formId", formIds);
            }

            if (data.TryGetProperty("approvalData", out var approvalData) && approvalData.ValueKind == JsonValueKind.Object)
            {
                TryAddStringProp(approvalData, "formId", formIds);
            }

            if (data.TryGetProperty("httpData", out var httpData) && httpData.ValueKind == JsonValueKind.Object)
            {
                TryAddStringProp(httpData, "connectionRef", connectionRefs);
            }

            if (data.TryGetProperty("smartObjectData", out var soData) && soData.ValueKind == JsonValueKind.Object)
            {
                TryAddStringProp(soData, "smartObjectRef", smartObjectRefs);
            }

            // Recurse into Stage sub-workflows
            if (data.TryGetProperty("stageData", out var stageData) &&
                stageData.ValueKind == JsonValueKind.Object &&
                stageData.TryGetProperty("subWorkflow", out var subWf) &&
                subWf.ValueKind == JsonValueKind.Object &&
                subWf.TryGetProperty("nodes", out var subNodes) &&
                subNodes.ValueKind == JsonValueKind.Array)
            {
                ScanNodesArray(subNodes, formIds, smartObjectRefs, connectionRefs);
            }
        }
    }

    private static void ExtractSmartObjectRefsFromFormFields(string? fieldsJson, HashSet<string> smartObjectRefs)
    {
        if (string.IsNullOrWhiteSpace(fieldsJson)) return;
        try
        {
            using var doc = JsonDocument.Parse(fieldsJson);
            if (doc.RootElement.ValueKind != JsonValueKind.Array) return;

            foreach (var field in doc.RootElement.EnumerateArray())
            {
                if (field.ValueKind != JsonValueKind.Object) continue;
                TryAddStringProp(field, "smartObjectId", smartObjectRefs);
                TryAddStringProp(field, "lookupSmartObjectId", smartObjectRefs);

                if (field.TryGetProperty("lookupConfig", out var lookup) && lookup.ValueKind == JsonValueKind.Object)
                {
                    TryAddStringProp(lookup, "smartObjectId", smartObjectRefs);
                    TryAddStringProp(lookup, "smartObjectRef", smartObjectRefs);
                }
            }
        }
        catch
        {
            // Ignore malformed fields JSON
        }
    }

    private static void ExtractConnectionRefsFromMethods(string? methodsJson, HashSet<string> connectionRefs)
    {
        if (string.IsNullOrWhiteSpace(methodsJson)) return;
        try
        {
            using var doc = JsonDocument.Parse(methodsJson);
            if (doc.RootElement.ValueKind != JsonValueKind.Array) return;

            foreach (var method in doc.RootElement.EnumerateArray())
            {
                if (method.ValueKind != JsonValueKind.Object) continue;
                if (method.TryGetProperty("binding", out var binding) && binding.ValueKind == JsonValueKind.Object)
                {
                    TryAddStringProp(binding, "connectionRef", connectionRefs);
                    TryAddStringProp(binding, "connectionId", connectionRefs);
                }
            }
        }
        catch
        {
            // Ignore malformed methods JSON
        }
    }

    private static SmartObjectEntity? ResolveSmartObject(string rawRef, IReadOnlyList<SmartObjectEntity> all)
    {
        string trimmed = rawRef.Trim();
        var byId = all.FirstOrDefault(s => string.Equals(s.Id, trimmed, StringComparison.OrdinalIgnoreCase));
        if (byId != null) return byId;

        int atIdx = trimmed.LastIndexOf('@');
        if (atIdx > 0 && int.TryParse(trimmed[(atIdx + 1)..], out int version))
        {
            string namePart = trimmed[..atIdx].Trim();
            var exact = all.FirstOrDefault(s =>
                string.Equals(s.Name, namePart, StringComparison.OrdinalIgnoreCase) && s.Version == version);
            if (exact != null) return exact;
        }

        return all
            .Where(s => string.Equals(s.Name, trimmed, StringComparison.OrdinalIgnoreCase))
            .OrderByDescending(s => s.Status == SmartObjectStatus.Published)
            .ThenByDescending(s => s.Version)
            .FirstOrDefault();
    }

    private static void TryAddStringProp(JsonElement obj, string propName, HashSet<string> target)
    {
        if (obj.TryGetProperty(propName, out var prop) && prop.ValueKind == JsonValueKind.String)
        {
            string? val = prop.GetString();
            if (!string.IsNullOrWhiteSpace(val))
            {
                target.Add(val.Trim());
            }
        }
    }
}
