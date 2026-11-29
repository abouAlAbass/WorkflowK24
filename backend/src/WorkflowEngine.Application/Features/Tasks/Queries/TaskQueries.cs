using WorkflowEngine.Domain.Enums;
using TaskStatus = WorkflowEngine.Domain.Enums.TaskStatus;

namespace WorkflowEngine.Application.Features.Tasks.Queries;

public record GetTasksQuery(
    string CurrentUserId,
    IReadOnlyList<string> CurrentUserRoles,
    IReadOnlyList<string>? CurrentUserGroups = null,
    TaskStatus? Status = null,
    string? CurrentUserSub = null
);

public record GetTasksByAssigneeQuery(
    string AssigneeId,
    TaskStatus? Status = null,
    string? CurrentUserId = null,
    IReadOnlyList<string>? CurrentUserRoles = null,
    IReadOnlyList<string>? CurrentUserGroups = null,
    string? CurrentUserSub = null
);

public record GetTasksByInstanceIdQuery(
    string InstanceId,
    string? CurrentUserId = null,
    IReadOnlyList<string>? CurrentUserRoles = null,
    IReadOnlyList<string>? CurrentUserGroups = null,
    string? CurrentUserSub = null
);

public record GetTaskByIdQuery(
    string TaskId,
    string? CurrentUserId = null,
    IReadOnlyList<string>? CurrentUserRoles = null,
    IReadOnlyList<string>? CurrentUserGroups = null,
    string? CurrentUserSub = null
);

public record GetTaskAssignmentsQuery(
    string TaskId,
    string CurrentUserId,
    IReadOnlyList<string> CurrentUserRoles,
    IReadOnlyList<string>? CurrentUserGroups = null,
    string? CurrentUserSub = null
);

public record GetDelegationRulesQuery(
    string CurrentUserId,
    IReadOnlyList<string> CurrentUserRoles,
    bool IncludeAll = false
);
