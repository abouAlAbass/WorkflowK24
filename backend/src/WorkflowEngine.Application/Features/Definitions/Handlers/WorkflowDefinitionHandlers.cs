using System.Security.Cryptography;
using System.Text.Json;
using WorkflowEngine.Application.Common.Exceptions;
using WorkflowEngine.Application.Common.Interfaces;
using WorkflowEngine.Application.Features.Definitions.Commands;
using WorkflowEngine.Application.Features.Definitions.DTOs;
using WorkflowEngine.Application.Features.Definitions.Queries;
using WorkflowEngine.Application.Services;
using WorkflowEngine.Application.Services.SmartObjects;
using WorkflowEngine.Domain.Entities;
using WorkflowEngine.Domain.Repositories;
using WorkflowEngine.Domain.ValueObjects;

namespace WorkflowEngine.Application.Features.Definitions.Handlers;

/// <summary>
/// Wolverine CQRS handlers for workflow definition operations.
/// </summary>
public class WorkflowDefinitionHandlers
{
    private readonly IWorkflowDefinitionRepository _definitionRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ISmartObjectContractValidator? _smartObjectContractValidator;
    private readonly IParallelGraphValidator? _parallelGraphValidator;
    private readonly ISecretProtector? _secretProtector;
    private readonly IWorkflowInstanceRepository? _instanceRepository;

    public WorkflowDefinitionHandlers(
        IWorkflowDefinitionRepository definitionRepository,
        IUnitOfWork unitOfWork,
        ISmartObjectContractValidator? smartObjectContractValidator = null,
        IParallelGraphValidator? parallelGraphValidator = null,
        ISecretProtector? secretProtector = null,
        IWorkflowInstanceRepository? instanceRepository = null)
    {
        _definitionRepository = definitionRepository ?? throw new ArgumentNullException(nameof(definitionRepository));
        _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
        _smartObjectContractValidator = smartObjectContractValidator;
        _parallelGraphValidator = parallelGraphValidator;
        _secretProtector = secretProtector;
        _instanceRepository = instanceRepository;
    }

    public async Task<WorkflowDefinitionCreatedResult> Handle(CreateWorkflowDefinitionCommand command, CancellationToken ct)
    {
        _parallelGraphValidator?.ValidateGraph(command.GraphJson);

        if (_smartObjectContractValidator != null)
        {
            await _smartObjectContractValidator.ValidateGraphAsync(command.GraphJson, ct);
        }

        // Extract trigger configuration (CRON / Webhook) from graph start/trigger node or command overrides
        var (resolvedCron, webhookEnabled, resolvedTriggerConfigJson) = ExtractTriggerMetadata(command);
        if (!string.IsNullOrWhiteSpace(resolvedCron) && !CronTriggerService.TryParseCron(resolvedCron, out _, out string? cronError))
        {
            throw new WorkflowContractValidationException(
                $"Invalid CRON expression '{resolvedCron}': {cronError}",
                new[] { $"CRON expression '{resolvedCron}' is invalid: {cronError}" },
                "INVALID_CRON_EXPRESSION");
        }

        var definition = await _definitionRepository.GetByKeyWithVersionsAsync(command.WorkflowKey, ct);

        if (definition == null)
        {
            definition = new WorkflowDefinition(
                command.WorkflowKey,
                command.Name,
                command.CreatedBy,
                command.Description,
                command.Category);

            _definitionRepository.Add(definition);
        }
        else
        {
            definition.UpdateMetadata(command.Name, command.Description, command.Category);
        }

        definition.UpdateTriggerConfig(resolvedTriggerConfigJson, resolvedCron);

        if (webhookEnabled && string.IsNullOrWhiteSpace(definition.WebhookSecretEncrypted) && _secretProtector != null)
        {
            string generatedSecret = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
            definition.SetWebhookSecretEncrypted(_secretProtector.Protect(generatedSecret, SecretPurposes.Webhooks));
        }

        var version = definition.AddVersion(
            command.GraphJson,
            command.CreatedBy,
            string.IsNullOrWhiteSpace(command.Changelog)
                ? "Version published via Visual Designer"
                : command.Changelog.Trim(),
            setActive: true);

        await _unitOfWork.SaveChangesAsync(ct);

        return new WorkflowDefinitionCreatedResult(
            definition.DefinitionId,
            version.VersionId,
            definition.WorkflowKey,
            version.VersionNumber);
    }

    public async Task<WebhookSecretRotatedResult?> Handle(RotateWebhookSecretCommand command, CancellationToken ct)
    {
        if (_secretProtector == null)
        {
            throw new InvalidOperationException("ISecretProtector is required to rotate webhook secrets.");
        }

        var definition = await _definitionRepository.GetByKeyWithVersionsAsync(command.WorkflowKey, ct);
        if (definition == null)
        {
            return null;
        }

        string plainSecret = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
        string protectedSecret = _secretProtector.Protect(plainSecret, SecretPurposes.Webhooks);
        definition.SetWebhookSecretEncrypted(protectedSecret);

        await _unitOfWork.SaveChangesAsync(ct);

        return new WebhookSecretRotatedResult(
            definition.WorkflowKey,
            $"/api/webhooks/{definition.WorkflowKey}",
            plainSecret,
            DateTime.UtcNow);
    }

    public async Task<IReadOnlyList<WorkflowDefinitionSummaryDto>> Handle(GetWorkflowDefinitionsQuery query, CancellationToken ct)
    {
        var definitions = await _definitionRepository.GetAllAsync(ct);

        return definitions.Select(d =>
        {
            var activeVersion = d.Versions.FirstOrDefault(v => v.IsActive) ?? d.Versions.OrderByDescending(v => v.VersionNumber).FirstOrDefault();
            return new WorkflowDefinitionSummaryDto(
                d.DefinitionId,
                d.WorkflowKey,
                d.Name,
                d.Description,
                d.Category,
                d.CreatedBy,
                d.CreatedAt,
                d.UpdatedAt,
                activeVersion?.VersionNumber ?? 0,
                activeVersion?.GraphJson,
                !string.IsNullOrWhiteSpace(d.WebhookSecretEncrypted),
                d.CronExpression,
                d.LastCronTriggeredAt,
                d.Versions.Count);
        }).ToList();
    }

    public async Task<WorkflowDefinitionSummaryDto?> Handle(GetWorkflowDefinitionByKeyQuery query, CancellationToken ct)
    {
        var definition = await _definitionRepository.GetByKeyWithVersionsAsync(query.WorkflowKey, ct);
        if (definition == null) return null;

        var activeVersion = definition.Versions.FirstOrDefault(v => v.IsActive) ?? definition.Versions.OrderByDescending(v => v.VersionNumber).FirstOrDefault();
        return new WorkflowDefinitionSummaryDto(
            definition.DefinitionId,
            definition.WorkflowKey,
            definition.Name,
            definition.Description,
            definition.Category,
            definition.CreatedBy,
            definition.CreatedAt,
            definition.UpdatedAt,
            activeVersion?.VersionNumber ?? 0,
            activeVersion?.GraphJson,
            !string.IsNullOrWhiteSpace(definition.WebhookSecretEncrypted),
            definition.CronExpression,
            definition.LastCronTriggeredAt,
            definition.Versions.Count);
    }

    public async Task<IReadOnlyList<WorkflowVersionDto>?> Handle(GetWorkflowDefinitionVersionsQuery query, CancellationToken ct)
    {
        var definition = await _definitionRepository.GetByKeyWithVersionsAsync(query.WorkflowKey, ct);
        if (definition == null) return null;

        var activeCountsByVersionId = new Dictionary<int, int>();
        if (_instanceRepository != null)
        {
            var instances = await _instanceRepository.GetAllAsync(null, ct);
            foreach (var inst in instances)
            {
                if (string.Equals(inst.WorkflowKey, definition.WorkflowKey, StringComparison.OrdinalIgnoreCase) &&
                    inst.Status != WorkflowEngine.Domain.Enums.WorkflowStatus.Completed &&
                    inst.Status != WorkflowEngine.Domain.Enums.WorkflowStatus.Cancelled)
                {
                    activeCountsByVersionId[inst.VersionId] = activeCountsByVersionId.GetValueOrDefault(inst.VersionId) + 1;
                }
            }
        }

        return definition.Versions
            .OrderByDescending(v => v.VersionNumber)
            .Select(v => new WorkflowVersionDto(
                v.VersionId,
                v.DefinitionId,
                v.VersionNumber,
                v.GraphJson,
                v.IsActive,
                v.PublishedBy,
                v.PublishedAt,
                v.Changelog,
                activeCountsByVersionId.GetValueOrDefault(v.VersionId)))
            .ToList();
    }

    public async Task<bool> Handle(DeleteWorkflowDefinitionCommand command, CancellationToken ct)
    {
        bool deleted = await _definitionRepository.DeleteByKeyAsync(command.WorkflowKey, ct);
        if (deleted)
        {
            await _unitOfWork.SaveChangesAsync(ct);
        }

        return deleted;
    }

    private static (string? CronExpression, bool WebhookEnabled, string? TriggerConfigJson) ExtractTriggerMetadata(
        CreateWorkflowDefinitionCommand command)
    {
        string? cronExpression = string.IsNullOrWhiteSpace(command.CronExpression) ? null : command.CronExpression.Trim();
        bool webhookEnabled = false;
        string? triggerConfigJson = command.TriggerConfigJson;

        if (!string.IsNullOrWhiteSpace(command.GraphJson))
        {
            try
            {
                var graph = JsonSerializer.Deserialize<ReactFlowGraph>(command.GraphJson);
                var triggerNode = graph?.Nodes.FirstOrDefault(n =>
                    n.Data.NodeType.Equals("trigger", StringComparison.OrdinalIgnoreCase) ||
                    n.Data.NodeType.Equals("start", StringComparison.OrdinalIgnoreCase));

                var triggerData = triggerNode?.Data.TriggerData;
                if (triggerData != null)
                {
                    if (string.Equals(triggerData.TriggerType, "webhook", StringComparison.OrdinalIgnoreCase) ||
                        triggerData.WebhookEnabled == true)
                    {
                        webhookEnabled = true;
                    }

                    if (string.IsNullOrWhiteSpace(cronExpression) &&
                        !string.IsNullOrWhiteSpace(triggerData.CronExpression) &&
                        (string.Equals(triggerData.TriggerType, "cron", StringComparison.OrdinalIgnoreCase) ||
                         string.Equals(triggerData.TriggerType, "scheduled", StringComparison.OrdinalIgnoreCase)))
                    {
                        cronExpression = triggerData.CronExpression.Trim();
                    }

                    if (string.IsNullOrWhiteSpace(triggerConfigJson))
                    {
                        triggerConfigJson = JsonSerializer.Serialize(new
                        {
                            triggerType = triggerData.TriggerType,
                            webhookEnabled,
                            cronExpression
                        });
                    }
                }
            }
            catch
            {
                // Ignore malformed graph metadata here; other validators handle structural errors
            }
        }

        return (cronExpression, webhookEnabled, triggerConfigJson);
    }
}
