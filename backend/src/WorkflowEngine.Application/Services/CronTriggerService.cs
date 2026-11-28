using Cronos;
using WorkflowEngine.Domain.Repositories;

namespace WorkflowEngine.Application.Services;

public record CronTriggerEvaluationResult(
    int TriggeredCount,
    IReadOnlyList<string> TriggeredWorkflowKeys,
    IReadOnlyList<string> StartedInstanceIds
);

public interface ICronTriggerService
{
    Task<CronTriggerEvaluationResult> EvaluateAndTriggerDueWorkflowsAsync(DateTime? nowUtc = null, CancellationToken ct = default);
}

/// <summary>
/// Evaluates active published workflow definitions with a valid CRON schedule
/// and starts at most one workflow instance per CRON schedule window.
/// </summary>
public class CronTriggerService : ICronTriggerService
{
    private readonly IWorkflowDefinitionRepository _definitionRepository;
    private readonly IWorkflowInstanceStarter _instanceStarter;
    private readonly IUnitOfWork _unitOfWork;

    public CronTriggerService(
        IWorkflowDefinitionRepository definitionRepository,
        IWorkflowInstanceStarter instanceStarter,
        IUnitOfWork unitOfWork)
    {
        _definitionRepository = definitionRepository ?? throw new ArgumentNullException(nameof(definitionRepository));
        _instanceStarter = instanceStarter ?? throw new ArgumentNullException(nameof(instanceStarter));
        _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
    }

    public static bool TryParseCron(string? rawExpression, out CronExpression? expression, out string? error)
    {
        expression = null;
        error = null;
        if (string.IsNullOrWhiteSpace(rawExpression))
        {
            error = "CRON expression cannot be empty.";
            return false;
        }

        string trimmed = rawExpression.Trim();
        int fieldCount = trimmed.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length;
        CronFormat format = fieldCount == 6 ? CronFormat.IncludeSeconds : CronFormat.Standard;

        try
        {
            expression = CronExpression.Parse(trimmed, format);
            return true;
        }
        catch (CronFormatException ex)
        {
            error = ex.Message;
            return false;
        }
    }

    public async Task<CronTriggerEvaluationResult> EvaluateAndTriggerDueWorkflowsAsync(DateTime? nowUtc = null, CancellationToken ct = default)
    {
        DateTime utcNow = DateTime.SpecifyKind((nowUtc ?? DateTime.UtcNow).ToUniversalTime(), DateTimeKind.Utc);
        var scheduledDefinitions = await _definitionRepository.GetScheduledDefinitionsAsync(ct);

        if (scheduledDefinitions.Count == 0)
        {
            return new CronTriggerEvaluationResult(0, Array.Empty<string>(), Array.Empty<string>());
        }

        var triggeredKeys = new List<string>();
        var startedInstanceIds = new List<string>();

        foreach (var candidate in scheduledDefinitions)
        {
            if (!TryParseCron(candidate.CronExpression, out var cron, out _) || cron is null)
            {
                continue;
            }

            if (!IsDue(cron, candidate.LastCronTriggeredAt, utcNow, out DateTime occurrenceUtc))
            {
                continue;
            }

            string? instanceId = await _unitOfWork.ExecuteInTransactionAsync(async txCt =>
            {
                var definition = await _definitionRepository.GetByKeyWithVersionsAsync(candidate.WorkflowKey, txCt);
                if (definition == null ||
                    string.IsNullOrWhiteSpace(definition.CronExpression) ||
                    !definition.Versions.Any(v => v.IsActive))
                {
                    return null;
                }

                if (!TryParseCron(definition.CronExpression, out var txCron, out _) || txCron is null)
                {
                    return null;
                }

                if (!IsDue(txCron, definition.LastCronTriggeredAt, utcNow, out DateTime txOccurrenceUtc))
                {
                    return null;
                }

                var triggerVars = new Dictionary<string, object>
                {
                    ["cronExpression"] = definition.CronExpression,
                    ["cronScheduledAt"] = txOccurrenceUtc.ToString("O")
                };

                var instance = await _instanceStarter.StartAsync(
                    definition.WorkflowKey,
                    initiatorId: "cron-scheduler",
                    triggerVariables: triggerVars,
                    ct: txCt);

                definition.MarkCronTriggered(utcNow);
                await _unitOfWork.SaveChangesAsync(txCt);
                return instance.InstanceId;
            }, ct);

            if (!string.IsNullOrWhiteSpace(instanceId))
            {
                triggeredKeys.Add(candidate.WorkflowKey);
                startedInstanceIds.Add(instanceId);
            }
        }

        return new CronTriggerEvaluationResult(startedInstanceIds.Count, triggeredKeys, startedInstanceIds);
    }

    private static bool IsDue(CronExpression cron, DateTime? lastTriggeredAtUtc, DateTime utcNow, out DateTime occurrenceUtc)
    {
        DateTime referenceTime;
        if (lastTriggeredAtUtc.HasValue)
        {
            referenceTime = DateTime.SpecifyKind(lastTriggeredAtUtc.Value.ToUniversalTime(), DateTimeKind.Utc);
        }
        else
        {
            // First evaluation: check if the current minute window matches
            var currentMinuteStart = new DateTime(utcNow.Year, utcNow.Month, utcNow.Day, utcNow.Hour, utcNow.Minute, 0, DateTimeKind.Utc);
            referenceTime = currentMinuteStart.AddTicks(-1);
        }

        DateTime? next = cron.GetNextOccurrence(referenceTime, TimeZoneInfo.Utc, inclusive: false);
        if (next.HasValue && next.Value <= utcNow)
        {
            occurrenceUtc = DateTime.SpecifyKind(next.Value, DateTimeKind.Utc);
            return true;
        }

        occurrenceUtc = default;
        return false;
    }
}
