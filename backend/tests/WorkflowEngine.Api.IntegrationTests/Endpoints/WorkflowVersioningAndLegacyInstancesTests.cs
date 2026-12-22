using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;
using WorkflowEngine.Api.Endpoints;
using WorkflowEngine.Application.Features.Definitions.DTOs;
using WorkflowEngine.Application.Features.Instances.DTOs;
using WorkflowEngine.Application.Features.Tasks.DTOs;
using WorkflowEngine.Infrastructure.Persistence;
using Xunit;

namespace WorkflowEngine.Api.IntegrationTests.Endpoints;

/// <summary>
/// Verifies immutable workflow versioning:
/// - Publishing v2 on an existing workflow key preserves v1's GraphJson schema.
/// - In-flight instances started on v1 remain pinned to legacy v1 until completion.
/// - New instances started after v2 is published execute on v2.
/// - GET /api/definitions/{key}/versions exposes all versions + active instance counts.
/// </summary>
public class WorkflowVersioningAndLegacyInstancesTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public WorkflowVersioningAndLegacyInstancesTests(TestWebApplicationFactory factory)
    {
        _factory = factory;
    }

    private async Task<HttpClient> CreateAuthenticatedClientAsync(
        string email = "adel.sebti@corp.internal",
        string password = DatabaseInitializer.DefaultSeedPassword)
    {
        var client = _factory.CreateClient();
        var loginRes = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(email, password));
        loginRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await loginRes.Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", body!.Token);
        return client;
    }

    private static string V1SingleApprovalGraph(string wfKey) => $$"""
    {
      "id": "{{wfKey}}",
      "name": "Legacy V1 Workflow",
      "version": "1.0",
      "nodes": [
        { "id": "trig-1", "type": "trigger", "position": { "x": 0, "y": 0 }, "data": { "nodeType": "trigger", "label": "Start V1" } },
        {
          "id": "appr-v1",
          "type": "approval",
          "position": { "x": 200, "y": 0 },
          "data": {
            "nodeType": "approval",
            "label": "V1 Single Approval",
            "approvalData": {
              "assignmentType": "user",
              "assignee": "adel.sebti@corp.internal",
              "outcomes": [{ "id": "approve", "label": "Approve", "color": "#059669" }]
            }
          }
        },
        { "id": "end-v1", "type": "end", "position": { "x": 400, "y": 0 }, "data": { "nodeType": "end", "label": "End V1", "endData": { "status": "completed" } } }
      ],
      "edges": [
        { "id": "e1", "source": "trig-1", "target": "appr-v1" },
        { "id": "e2", "source": "appr-v1", "target": "end-v1", "sourceHandle": "approve" }
      ]
    }
    """;

    private static string V2TwoStepApprovalGraph(string wfKey) => $$"""
    {
      "id": "{{wfKey}}",
      "name": "Upgraded V2 Workflow",
      "version": "2.0",
      "nodes": [
        { "id": "trig-1", "type": "trigger", "position": { "x": 0, "y": 0 }, "data": { "nodeType": "trigger", "label": "Start V2" } },
        {
          "id": "appr-v2-step1",
          "type": "approval",
          "position": { "x": 200, "y": 0 },
          "data": {
            "nodeType": "approval",
            "label": "V2 First Approval",
            "approvalData": {
              "assignmentType": "user",
              "assignee": "adel.sebti@corp.internal",
              "outcomes": [{ "id": "approve", "label": "Approve", "color": "#059669" }]
            }
          }
        },
        {
          "id": "appr-v2-step2",
          "type": "approval",
          "position": { "x": 420, "y": 0 },
          "data": {
            "nodeType": "approval",
            "label": "V2 Second Approval",
            "approvalData": {
              "assignmentType": "user",
              "assignee": "adel.sebti@corp.internal",
              "outcomes": [{ "id": "approve", "label": "Final Approve", "color": "#059669" }]
            }
          }
        },
        { "id": "end-v2", "type": "end", "position": { "x": 640, "y": 0 }, "data": { "nodeType": "end", "label": "End V2", "endData": { "status": "completed" } } }
      ],
      "edges": [
        { "id": "e1", "source": "trig-1", "target": "appr-v2-step1" },
        { "id": "e2", "source": "appr-v2-step1", "target": "appr-v2-step2", "sourceHandle": "approve" },
        { "id": "e3", "source": "appr-v2-step2", "target": "end-v2", "sourceHandle": "approve" }
      ]
    }
    """;

    [Fact]
    public async Task PublishingNewVersion_PreservesLegacySchemaAndKeepsRunningInstancesOnLegacyVersion()
    {
        var client = await CreateAuthenticatedClientAsync();
        string wfKey = $"wf-ver-{Guid.NewGuid():N}"[..18];

        // 1. Publish v1
        var v1Res = await client.PostAsJsonAsync("/api/definitions", new
        {
            workflowKey = wfKey,
            name = "Permit Workflow v1",
            graphJson = V1SingleApprovalGraph(wfKey),
            createdBy = "adel.sebti@corp.internal",
            category = "Operations",
            changelog = "Initial v1 release"
        });
        v1Res.StatusCode.Should().Be(HttpStatusCode.Created);
        var v1Created = await v1Res.Content.ReadFromJsonAsync<WorkflowDefinitionCreatedResult>();
        v1Created!.VersionNumber.Should().Be(1);

        // 2. Start Instance A on v1 (now paused at appr-v1)
        var startARes = await client.PostAsJsonAsync("/api/instances/start", new
        {
            workflowKey = wfKey,
            initiatorId = "adel.sebti@corp.internal"
        });
        startARes.StatusCode.Should().Be(HttpStatusCode.OK);
        var instanceA = (await startARes.Content.ReadFromJsonAsync<WorkflowInstanceStartedResult>())!.InstanceId;

        // 3. Publish v2 on the SAME workflowKey with a 2-step approval graph
        var v2Res = await client.PostAsJsonAsync("/api/definitions", new
        {
            workflowKey = wfKey,
            name = "Permit Workflow v2",
            graphJson = V2TwoStepApprovalGraph(wfKey),
            createdBy = "adel.sebti@corp.internal",
            category = "Operations",
            changelog = "Added second approval step in v2"
        });
        v2Res.StatusCode.Should().Be(HttpStatusCode.Created);
        var v2Created = await v2Res.Content.ReadFromJsonAsync<WorkflowDefinitionCreatedResult>();
        v2Created!.VersionNumber.Should().Be(2);

        // 4. Verify GET /api/definitions/{key}/versions preserves BOTH v1 & v2 schemas and tracks active legacy instance
        var versionsRes = await client.GetAsync($"/api/definitions/{wfKey}/versions");
        versionsRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var versions = await versionsRes.Content.ReadFromJsonAsync<List<WorkflowVersionDto>>();
        versions.Should().NotBeNull();
        versions!.Should().HaveCount(2);

        var ver2 = versions.Single(v => v.VersionNumber == 2);
        var ver1 = versions.Single(v => v.VersionNumber == 1);

        ver2.IsActive.Should().BeTrue();
        ver2.Changelog.Should().Be("Added second approval step in v2");
        ver2.GraphJson.Should().Contain("appr-v2-step2");
        ver2.ActiveInstancesCount.Should().Be(0);

        ver1.IsActive.Should().BeFalse();
        ver1.Changelog.Should().Be("Initial v1 release");
        ver1.GraphJson.Should().Contain("appr-v1");
        ver1.GraphJson.Should().NotContain("appr-v2-step2");
        ver1.ActiveInstancesCount.Should().Be(1, "Instance A is still running on legacy v1");

        // 5. Start Instance B -> must run on v2 (first step = appr-v2-step1, then advances to appr-v2-step2)
        var startBRes = await client.PostAsJsonAsync("/api/instances/start", new
        {
            workflowKey = wfKey,
            initiatorId = "adel.sebti@corp.internal"
        });
        startBRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var instanceB = (await startBRes.Content.ReadFromJsonAsync<WorkflowInstanceStartedResult>())!.InstanceId;

        var tasksB1 = await client.GetFromJsonAsync<List<WorkflowTaskDto>>($"/api/tasks/instance/{instanceB}");
        tasksB1.Should().ContainSingle(t => t.TaskTitle == "V2 First Approval");

        (await client.PostAsJsonAsync($"/api/tasks/{tasksB1!.Single().TaskId}/complete", new { outcome = "approve" }))
            .StatusCode.Should().Be(HttpStatusCode.OK);

        var tasksB2 = await client.GetFromJsonAsync<List<WorkflowTaskDto>>($"/api/tasks/instance/{instanceB}");
        tasksB2.Should().Contain(t => t.TaskTitle == "V2 Second Approval" && t.Status == "Pending");

        // 6. Complete Instance A's legacy v1 task -> must go directly to Completed (end-v1), NOT v2's second approval
        var tasksA = await client.GetFromJsonAsync<List<WorkflowTaskDto>>($"/api/tasks/instance/{instanceA}");
        tasksA.Should().ContainSingle(t => t.TaskTitle == "V1 Single Approval");

        (await client.PostAsJsonAsync($"/api/tasks/{tasksA!.Single().TaskId}/complete", new { outcome = "approve" }))
            .StatusCode.Should().Be(HttpStatusCode.OK);

        var instARes = await client.GetAsync($"/api/instances/{instanceA}");
        using var instADoc = JsonDocument.Parse(await instARes.Content.ReadAsStringAsync());
        instADoc.RootElement.GetProperty("status").GetString().Should().Be("Completed");
        instADoc.RootElement.GetProperty("currentNodeId").GetString().Should().Be("end-v1");
    }
}
