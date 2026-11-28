using System.Text.Json;
using WorkflowEngine.Domain.Enums;
using WorkflowEngine.Domain.Repositories;
using WorkflowEngine.Domain.ValueObjects;

namespace WorkflowEngine.Application.Services;

public record TimerResumeBatchResult(
    int ResumedCount,
    IReadOnlyList<string> ResumedInstanceIds
);

public interface ITimerResumeService
{
    Task<TimerResumeBatchResult> ProcessDueTimersAsync(DateTime? nowUtc = null, CancellationToken ct = default);
}

/// <summary>
/// Polls Waiting workflow instances whose WakeUpAt &lt;= UtcNow (ignoring Suspended instances),
/// locks optimistically via Version, and resumes execution from the waiting timer node.
/// </summary>
public class TimerResumeService : ITimerResumeService
{
    private readonly IWorkflowInstanceRepository _instanceRepository;
    private readonly IWorkflowExecutionEngine _executionEngine;
    private readonly IUnitOfWork _unitOfWork;

    public TimerResumeService(
        IWorkflowInstanceRepository instanceRepository,
        IWorkflowExecutionEngine executionEngine,
        IUnitOfWork unitOfWork)
    {
        _instanceRepository = instanceRepository ?? throw new ArgumentNullException(nameof(instanceRepository));
        _executionEngine = executionEngine ?? throw new ArgumentNullException(nameof(executionEngine));
        _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
    }

    public async Task<TimerResumeBatchResult> ProcessDueTimersAsync(DateTime? nowUtc = null, CancellationToken ct = default)
    {
        DateTime utcNow = DateTime.SpecifyKind((nowUtc ?? DateTime.UtcNow).ToUniversalTime(), DateTimeKind.Utc);
        var dueCandidates = await _instanceRepository.GetDueTimerInstancesAsync(utcNow, batchSize: 50, ct);
        if (dueCandidates.Count == 0)
        {
            return new TimerResumeBatchResult(0, Array.Empty<string>());
        }

        var resumedIds = new List<string>();

        foreach (var candidate in dueCandidates)
        {
            try
            {
                bool resumed = await _unitOfWork.ExecuteInTransactionAsync(async txCt =>
                {
                    var instance = await _instanceRepository.GetByIdWithDetailsAsync(candidate.InstanceId, txCt);
                    if (instance == null ||
                        instance.Status != WorkflowStatus.Waiting ||
                        !instance.WakeUpAt.HasValue ||
                        instance.WakeUpAt.Value > utcNow ||
                        string.IsNullOrWhiteSpace(instance.WaitingNodeId))
                    {
                        return false;
                    }

                    string waitingNodeId = instance.WaitingNodeId;
                    DateTime scheduledWakeUpAt = instance.WakeUpAt.Value;

                    // Transition Waiting -> Running via state machine & increment Version (optimistic concurrency lock)
                    instance.CompleteTimerWakeUp();

                    instance.AddEvent(
                        "Instance.TimerResumed",
                        waitingNodeId,
                        "system",
                        "system",
                        JsonSerializer.Serialize(new
                        {
                            nodeId = waitingNodeId,
                            scheduledWakeUpAt,
                            resumedAt = utcNow
                        }));

                    if (!string.IsNullOrWhiteSpace(instance.WorkflowVersion?.GraphJson))
                    {
                        var graph = JsonSerializer.Deserialize<ReactFlowGraph>(instance.WorkflowVersion.GraphJson);
                        if (graph != null)
                        {
                            await _executionEngine.ResumeAfterTimerAsync(instance, graph, waitingNodeId, txCt);
                        }
                    }

                    await _unitOfWork.SaveChangesAsync(txCt);
                    return true;
                }, ct);

                if (resumed)
                {
                    resumedIds.Add(candidate.InstanceId);
                }
            }
            catch (Exception ex) when (ex.GetType().Name.Contains("Concurrency", StringComparison.OrdinalIgnoreCase))
            {
                // Optimistic concurrency conflict: another worker already claimed and resumed this instance
            }
        }

        return new TimerResumeBatchResult(resumedIds.Count, resumedIds);
    }
}
