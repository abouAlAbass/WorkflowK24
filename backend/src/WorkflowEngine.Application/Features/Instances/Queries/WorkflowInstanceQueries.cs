using WorkflowEngine.Application.Features.Instances.DTOs;
using WorkflowEngine.Domain.Enums;

namespace WorkflowEngine.Application.Features.Instances.Queries;

public record GetActiveBottlenecksQuery(string? NodeId = null);
public record GetWorkflowInstancesQuery(
    WorkflowStatus? Status = null,
    string? CurrentUserId = null,
    string? CurrentUserSub = null,
    IReadOnlyList<string>? Roles = null,
    IReadOnlyList<string>? Groups = null
);
public record GetWorkflowInstanceByIdQuery(
    string InstanceId,
    string? CurrentUserId = null,
    string? CurrentUserSub = null,
    IReadOnlyList<string>? Roles = null,
    IReadOnlyList<string>? Groups = null
);
public record GetInstanceViewFlowQuery(
    string InstanceId,
    IReadOnlyList<string> Roles,
    IReadOnlyList<string> Permissions,
    string? CurrentUserId = null,
    string? CurrentUserSub = null,
    IReadOnlyList<string>? Groups = null
);
public record GetInstanceEventsQuery(
    string InstanceId,
    int AfterSeq,
    int Limit,
    IReadOnlyList<string> Roles,
    IReadOnlyList<string> Permissions,
    string? CurrentUserId = null,
    string? CurrentUserSub = null,
    IReadOnlyList<string>? Groups = null
);
