using System.Text.Json;
using System.Text.Json.Nodes;
using WorkflowEngine.Domain.Entities;

namespace WorkflowEngine.Application.Services.Executors;

/// <summary>
/// Pluggable node executor for deterministic variable assignments without eval.
/// Supports {{vars.x}}, string concatenation, arithmetic (+, -, *, /), and date functions (now(), addDays(...)).
/// </summary>
public class SetVariableNodeExecutor : INodeExecutor
{
    private static readonly HashSet<string> SupportedNodeTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "setVariable",
        "set_variable",
        "set-variable"
    };

    public bool CanExecute(string nodeType) => SupportedNodeTypes.Contains(nodeType);

    public Task<NodeExecutionResult> ExecuteAsync(NodeExecutionContext context, CancellationToken ct = default)
    {
        var instance = context.Instance;
        var node = context.Node;
        var assignments = node.Data.SetVariableData?.Assignments;

        if (assignments == null || assignments.Count == 0)
        {
            instance.AddEvent(
                "Node.VariablesSet",
                node.Id,
                "system",
                "system",
                JsonSerializer.Serialize(new { nodeId = node.Id, updatedVariables = Array.Empty<string>() }));
            return Task.FromResult(NodeExecutionResult.Completed());
        }

        var workingVars = ParseContextObject(instance.ContextVariablesJson);
        var sensitiveNames = new HashSet<string>(instance.GetSensitiveVariableNames(), StringComparer.OrdinalIgnoreCase);
        string executionKey = $"{instance.InstanceId}:{node.Id}";
        var updatedNames = new List<string>();

        try
        {
            foreach (var assignment in assignments)
            {
                if (string.IsNullOrWhiteSpace(assignment.TargetVar))
                {
                    return Task.FromResult(NodeExecutionResult.Faulted(
                        "SET_VARIABLE_CONFIG_INVALID",
                        "SetVariable assignment is missing a targetVar name."));
                }

                string targetName = assignment.TargetVar.Trim();
                if (targetName.StartsWith("vars.", StringComparison.OrdinalIgnoreCase))
                {
                    targetName = targetName[5..];
                }

                JsonNode? evaluated = SafeExpressionEvaluator.Evaluate(
                    assignment.Expression,
                    instance,
                    workingVars,
                    executionKey);

                workingVars[targetName] = evaluated;
                updatedNames.Add(targetName);
            }
        }
        catch (Exception ex)
        {
            return Task.FromResult(NodeExecutionResult.Faulted(
                "SET_VARIABLE_EVAL_ERROR",
                $"Failed to evaluate SetVariable expression at node '{node.Id}': {ex.Message}"));
        }

        instance.UpdateVariables(workingVars.ToJsonString());

        var eventSummary = new Dictionary<string, object?>();
        foreach (string name in updatedNames)
        {
            bool isSensitive = sensitiveNames.Contains(name) ||
                               name.Contains("password", StringComparison.OrdinalIgnoreCase) ||
                               name.Contains("secret", StringComparison.OrdinalIgnoreCase) ||
                               name.Contains("token", StringComparison.OrdinalIgnoreCase);
            eventSummary[name] = isSensitive ? "***" : workingVars[name];
        }

        instance.AddEvent(
            "Node.VariablesSet",
            node.Id,
            "system",
            "system",
            JsonSerializer.Serialize(new
            {
                nodeId = node.Id,
                updatedVariables = updatedNames,
                values = eventSummary
            }));

        return Task.FromResult(NodeExecutionResult.Completed());
    }

    private static JsonObject ParseContextObject(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return new JsonObject();
        }

        try
        {
            return JsonNode.Parse(json) as JsonObject ?? new JsonObject();
        }
        catch
        {
            return new JsonObject();
        }
    }
}
