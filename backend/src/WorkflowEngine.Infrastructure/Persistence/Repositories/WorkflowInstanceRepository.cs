using Microsoft.EntityFrameworkCore;
using WorkflowEngine.Domain.Entities;
using WorkflowEngine.Domain.Enums;
using TaskStatus = WorkflowEngine.Domain.Enums.TaskStatus;
using WorkflowEngine.Domain.Repositories;

namespace WorkflowEngine.Infrastructure.Persistence.Repositories;

public class WorkflowInstanceRepository : IWorkflowInstanceRepository
{
    private readonly WorkflowEngineDbContext _dbContext;

    public WorkflowInstanceRepository(WorkflowEngineDbContext dbContext)
    {
        _dbContext = dbContext ?? throw new ArgumentNullException(nameof(dbContext));
    }

    public async Task<WorkflowInstance?> GetByIdAsync(string instanceId, CancellationToken ct = default)
    {
        return await _dbContext.WorkflowInstances
            .Include(i => i.WorkflowVersion)
                .ThenInclude(v => v.Definition)
            .Include(i => i.Tasks)
            .Include(i => i.AuditLogs)
            .FirstOrDefaultAsync(i => i.InstanceId == instanceId, ct);
    }

    public async Task<WorkflowInstance?> GetByIdWithDetailsAsync(string instanceId, CancellationToken ct = default)
    {
        return await _dbContext.WorkflowInstances
            .Include(i => i.WorkflowVersion)
                .ThenInclude(v => v.Definition)
            .Include(i => i.Tasks)
            .Include(i => i.Errors)
            .Include(i => i.AuditLogs)
            .Include(i => i.Events)
            .Include(i => i.NodeExecutions)
            .Include(i => i.Tokens)
            .Include(i => i.JoinStates)
            .FirstOrDefaultAsync(i => i.InstanceId == instanceId, ct);
    }

    public async Task<IReadOnlyList<WorkflowInstance>> GetRunningInstancesAsync(string? nodeId = null, CancellationToken ct = default)
    {
        var query = _dbContext.WorkflowInstances
            .Include(i => i.Tasks.Where(t => t.Status == TaskStatus.Pending))
            .Where(i => i.Status == WorkflowStatus.Running);

        if (!string.IsNullOrWhiteSpace(nodeId))
        {
            query = query.Where(i => i.CurrentNodeId == nodeId);
        }

        return await query.OrderBy(i => i.StartedAt).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<WorkflowInstance>> GetDueTimerInstancesAsync(DateTime utcNow, int batchSize = 50, CancellationToken ct = default)
    {
        return await _dbContext.WorkflowInstances
            .Where(i => i.Status == WorkflowStatus.Waiting
                        && i.WakeUpAt != null
                        && i.WakeUpAt <= utcNow
                        && i.WaitingNodeId != null)
            .OrderBy(i => i.WakeUpAt)
            .Take(Math.Clamp(batchSize, 1, 500))
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<WorkflowInstance>> GetAllAsync(WorkflowStatus? status = null, CancellationToken ct = default)
    {
        var query = _dbContext.WorkflowInstances
            .Include(i => i.WorkflowVersion)
                .ThenInclude(v => v.Definition)
            .Include(i => i.Tasks)
            .Include(i => i.AuditLogs)
            .AsQueryable();

        if (status.HasValue)
        {
            query = query.Where(i => i.Status == status.Value);
        }

        return await query.OrderByDescending(i => i.StartedAt).ToListAsync(ct);
    }

    public void Add(WorkflowInstance instance)
    {
        _dbContext.WorkflowInstances.Add(instance);
    }

    public void Update(WorkflowInstance instance)
    {
        _dbContext.WorkflowInstances.Update(instance);
    }
}
