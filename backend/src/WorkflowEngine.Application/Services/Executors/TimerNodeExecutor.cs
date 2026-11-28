using System.Globalization;
using System.Text.Json;

namespace WorkflowEngine.Application.Services.Executors;

/// <summary>
/// Pluggable node executor for Timer / Delay BPM nodes.
/// Computes WakeUpAt from delaySeconds or untilIso, transitions the instance to Waiting
/// via WorkflowInstanceStateMachine, and emits Instance.TimerScheduled.
/// </summary>
public class TimerNodeExecutor : INodeExecutor
{
    private static readonly HashSet<string> SupportedNodeTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "timer",
        "delay",
        "wait"
    };

    public bool CanExecute(string nodeType) => SupportedNodeTypes.Contains(nodeType);

    public Task<NodeExecutionResult> ExecuteAsync(NodeExecutionContext context, CancellationToken ct = default)
    {
        var instance = context.Instance;
        var node = context.Node;
        var timerData = node.Data.TimerData;

        if (timerData == null)
        {
            return Task.FromResult(NodeExecutionResult.Faulted(
                "TIMER_CONFIG_INVALID",
                $"Timer node '{node.Id}' is missing 'timerData' configuration."));
        }

        DateTime utcNow = DateTime.UtcNow;
        DateTime wakeUpAtUtc;

        if (!string.IsNullOrWhiteSpace(timerData.UntilIso))
        {
            string executionKey = $"{instance.InstanceId}:{node.Id}";
            string resolvedIso = SafeTemplateResolver.ResolveString(timerData.UntilIso, instance, executionKey).Trim();

            if (!DateTime.TryParse(
                    resolvedIso,
                    CultureInfo.InvariantCulture,
                    DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal,
                    out var parsed))
            {
                return Task.FromResult(NodeExecutionResult.Faulted(
                    "TIMER_CONFIG_INVALID",
                    $"Timer node '{node.Id}' has an invalid 'untilIso' value: '{resolvedIso}'."));
            }

            wakeUpAtUtc = DateTime.SpecifyKind(parsed.ToUniversalTime(), DateTimeKind.Utc);
        }
        else if (timerData.DelaySeconds.HasValue)
        {
            if (timerData.DelaySeconds.Value < 0)
            {
                return Task.FromResult(NodeExecutionResult.Faulted(
                    "TIMER_CONFIG_INVALID",
                    $"Timer node '{node.Id}' cannot have a negative 'delaySeconds' value."));
            }

            wakeUpAtUtc = utcNow.AddSeconds(timerData.DelaySeconds.Value);
        }
        else
        {
            return Task.FromResult(NodeExecutionResult.Faulted(
                "TIMER_CONFIG_INVALID",
                $"Timer node '{node.Id}' must configure either 'delaySeconds' or 'untilIso'."));
        }

        instance.ScheduleTimer(node.Id, wakeUpAtUtc);

        instance.AddEvent(
            "Instance.TimerScheduled",
            node.Id,
            "system",
            "system",
            JsonSerializer.Serialize(new
            {
                nodeId = node.Id,
                wakeUpAt = wakeUpAtUtc,
                delaySeconds = timerData.DelaySeconds,
                untilIso = timerData.UntilIso
            }));

        return Task.FromResult(NodeExecutionResult.Waiting());
    }
}
