using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using WorkflowEngine.Api.Endpoints;
using WorkflowEngine.Application.Features.Instances.DTOs;
using WorkflowEngine.Application.Features.Tasks.DTOs;
using WorkflowEngine.Domain.Entities;
using WorkflowEngine.Domain.Security;
using WorkflowEngine.Infrastructure.Persistence;
using Xunit;

namespace WorkflowEngine.Api.IntegrationTests.Endpoints;

/// <summary>
/// Étape F.5 — Security hardening audit tests:
/// IDOR protection on tasks/instances, RBAC on diagnostics/bottlenecks/analytics,
/// DelegationRule delegator spoofing guard, and Production fail-fast startup secret guard.
/// </summary>
public class SecurityHardeningAuditTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public SecurityHardeningAuditTests(TestWebApplicationFactory factory)
    {
        _factory = factory;
    }

    private async Task<HttpClient> CreateAuthenticatedClientAsync(
        string email = "adel.sebti@corp.internal",
        string password = DatabaseInitializer.DefaultSeedPassword)
    {
        var client = _factory.CreateClient();
        var loginRes = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(email, password));
        loginRes.StatusCode.Should().Be(HttpStatusCode.OK, $"login failed for {email}");

        var body = await loginRes.Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", body!.Token);
        return client;
    }

    private async Task<string> EnsureEndUserAsync(string email, string name = "Audit End User", string group = "Operations")
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<WorkflowEngineDbContext>();
        var normalized = email.Trim().ToLowerInvariant();
        var existing = await db.SystemUsers.FirstOrDefaultAsync(u => u.Email == normalized);
        if (existing == null)
        {
            db.SystemUsers.Add(new SystemUser(
                $"usr-sec-{Guid.NewGuid():N}"[..24],
                name,
                normalized,
                Roles.EndUser,
                group,
                "Active",
                "/avatars/user-1.svg",
                PasswordHasher.HashPassword(DatabaseInitializer.DefaultSeedPassword)));
            await db.SaveChangesAsync();
        }
        return normalized;
    }

    private static string BuildApprovalGraphJson(string wfKey, string assigneeEmail) => $$"""
    {
      "id": "{{wfKey}}",
      "name": "Security Audit Workflow",
      "version": "1.0",
      "nodes": [
        {
          "id": "trig-start",
          "type": "trigger",
          "position": { "x": 0, "y": 0 },
          "data": { "nodeType": "trigger", "label": "Start" }
        },
        {
          "id": "appr-1",
          "type": "approval",
          "position": { "x": 220, "y": 0 },
          "data": {
            "nodeType": "approval",
            "label": "Manager Approval",
            "approvalData": {
              "assignmentType": "user",
              "assignee": "{{assigneeEmail}}",
              "outcomes": [
                { "id": "approve", "label": "Approve", "color": "#059669" },
                { "id": "reject", "label": "Reject", "color": "#DC2626" }
              ],
              "dueDateDays": 2
            }
          }
        },
        {
          "id": "end-1",
          "type": "end",
          "position": { "x": 450, "y": 0 },
          "data": { "nodeType": "end", "label": "Done", "endData": { "status": "completed" } }
        }
      ],
      "edges": [
        { "id": "e1", "source": "trig-start", "target": "appr-1" },
        { "id": "e2", "source": "appr-1", "target": "end-1", "sourceHandle": "approve" }
      ]
    }
    """;

    private async Task<(string InstanceId, WorkflowTaskDto Task)> StartApprovalWorkflowAsync(
        HttpClient adminClient,
        string initiatorEmail,
        string assigneeEmail)
    {
        string wfKey = $"wf-sec-{Guid.NewGuid():N}"[..24];
        var createDef = await adminClient.PostAsJsonAsync("/api/definitions", new
        {
            workflowKey = wfKey,
            name = $"Security WF {wfKey}",
            graphJson = BuildApprovalGraphJson(wfKey, assigneeEmail),
            createdBy = "adel.sebti@corp.internal",
            category = "Security"
        });
        createDef.StatusCode.Should().Be(HttpStatusCode.Created);

        var startRes = await adminClient.PostAsJsonAsync("/api/instances/start", new
        {
            workflowKey = wfKey,
            initiatorId = initiatorEmail
        });
        startRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var started = await startRes.Content.ReadFromJsonAsync<WorkflowInstanceStartedResult>();
        started.Should().NotBeNull();

        var tasks = await adminClient.GetFromJsonAsync<List<WorkflowTaskDto>>($"/api/tasks/instance/{started!.InstanceId}");
        tasks.Should().NotBeNull().And.ContainSingle();
        return (started.InstanceId, tasks![0]);
    }

    [Fact]
    public async Task TasksEndpoints_WhenEndUserAccessesAnotherUsersTaskOrAssignee_Returns403Forbidden()
    {
        var adminClient = await CreateAuthenticatedClientAsync("adel.sebti@corp.internal");
        string aliceEmail = await EnsureEndUserAsync($"alice.idor.{Guid.NewGuid():N}"[..22] + "@corp.internal", "Alice IDOR");
        string bobEmail = await EnsureEndUserAsync($"bob.idor.{Guid.NewGuid():N}"[..20] + "@corp.internal", "Bob IDOR");

        var (instanceId, aliceTask) = await StartApprovalWorkflowAsync(adminClient, aliceEmail, aliceEmail);

        var aliceClient = await CreateAuthenticatedClientAsync(aliceEmail);
        var bobClient = await CreateAuthenticatedClientAsync(bobEmail);

        // Alice (assignee & initiator) can access her own task and assignments
        (await aliceClient.GetAsync($"/api/tasks/{aliceTask.TaskId}")).StatusCode.Should().Be(HttpStatusCode.OK);
        (await aliceClient.GetAsync($"/api/tasks/assignee/{Uri.EscapeDataString(aliceEmail)}")).StatusCode.Should().Be(HttpStatusCode.OK);
        (await aliceClient.GetAsync($"/api/tasks/instance/{instanceId}")).StatusCode.Should().Be(HttpStatusCode.OK);
        (await aliceClient.GetAsync($"/api/tasks/{aliceTask.TaskId}/assignments")).StatusCode.Should().Be(HttpStatusCode.OK);

        // Bob (unrelated End User) MUST NOT see Alice's task in GET /api/tasks
        var bobTasks = await bobClient.GetFromJsonAsync<List<WorkflowTaskDto>>("/api/tasks");
        bobTasks.Should().NotBeNull();
        bobTasks!.Should().NotContain(t => t.TaskId == aliceTask.TaskId);

        // Bob MUST receive 403 Forbidden on all direct task read endpoints for Alice's task/instance
        (await bobClient.GetAsync($"/api/tasks/{aliceTask.TaskId}")).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await bobClient.GetAsync($"/api/tasks/assignee/{Uri.EscapeDataString(aliceEmail)}")).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await bobClient.GetAsync($"/api/tasks/instance/{instanceId}")).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await bobClient.GetAsync($"/api/tasks/{aliceTask.TaskId}/assignments")).StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task DiagnosticsAndBottlenecks_WhenCalledByEndUser_Returns403Forbidden()
    {
        var adminClient = await CreateAuthenticatedClientAsync("adel.sebti@corp.internal");
        string endUserEmail = await EnsureEndUserAsync($"diag.enduser.{Guid.NewGuid():N}"[..24] + "@corp.internal", "Diag End User");
        var (instanceId, _) = await StartApprovalWorkflowAsync(adminClient, endUserEmail, endUserEmail);

        var endUserClient = await CreateAuthenticatedClientAsync(endUserEmail);
        var designerClient = await CreateAuthenticatedClientAsync("designer@tamam.local");

        // End User is blocked with 403 Forbidden on diagnostics, bottlenecks, and analytics KPIs
        (await endUserClient.GetAsync($"/api/diagnostics/failing/{instanceId}")).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await endUserClient.GetAsync($"/api/diagnostics/timeline/{instanceId}")).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await endUserClient.GetAsync("/api/instances/bottlenecks")).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await endUserClient.GetAsync("/api/analytics/kpis")).StatusCode.Should().Be(HttpStatusCode.Forbidden);

        // Designer (workflows.write) and Admin remain authorized
        (await designerClient.GetAsync($"/api/diagnostics/timeline/{instanceId}")).StatusCode.Should().Be(HttpStatusCode.OK);
        (await designerClient.GetAsync("/api/instances/bottlenecks")).StatusCode.Should().Be(HttpStatusCode.OK);
        (await designerClient.GetAsync("/api/analytics/kpis")).StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task InstancesEndpoints_EndUserSeesOnlyOwnInstances_AndReceives403OnOthersFlow()
    {
        var adminClient = await CreateAuthenticatedClientAsync("adel.sebti@corp.internal");
        string aliceEmail = await EnsureEndUserAsync($"inst.alice.{Guid.NewGuid():N}"[..22] + "@corp.internal", "Instance Alice");
        string bobEmail = await EnsureEndUserAsync($"inst.bob.{Guid.NewGuid():N}"[..20] + "@corp.internal", "Instance Bob");

        var (aliceInstanceId, _) = await StartApprovalWorkflowAsync(adminClient, aliceEmail, "adel.sebti@corp.internal");
        var (bobInstanceId, _) = await StartApprovalWorkflowAsync(adminClient, bobEmail, "adel.sebti@corp.internal");

        var aliceClient = await CreateAuthenticatedClientAsync(aliceEmail);

        // GET /api/instances for End User returns only her own initiated/participating instances (ServicePortal "Mes suivis")
        var aliceInstances = await aliceClient.GetFromJsonAsync<List<WorkflowInstanceDto>>("/api/instances");
        aliceInstances.Should().NotBeNull();
        aliceInstances!.Should().Contain(i => i.InstanceId == aliceInstanceId);
        aliceInstances.Should().NotContain(i => i.InstanceId == bobInstanceId);

        // Alice can inspect her own instance, flow, and events
        (await aliceClient.GetAsync($"/api/instances/{aliceInstanceId}")).StatusCode.Should().Be(HttpStatusCode.OK);
        (await aliceClient.GetAsync($"/api/instances/{aliceInstanceId}/flow")).StatusCode.Should().Be(HttpStatusCode.OK);
        (await aliceClient.GetAsync($"/api/instances/{aliceInstanceId}/events")).StatusCode.Should().Be(HttpStatusCode.OK);

        // Alice receives 403 Forbidden on Bob's instance, flow, and events
        (await aliceClient.GetAsync($"/api/instances/{bobInstanceId}")).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await aliceClient.GetAsync($"/api/instances/{bobInstanceId}/flow")).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await aliceClient.GetAsync($"/api/instances/{bobInstanceId}/events")).StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task DelegationRules_NonAdminCannotCreateDelegationForAnotherUser()
    {
        string attackerEmail = await EnsureEndUserAsync($"del.attacker.{Guid.NewGuid():N}"[..24] + "@corp.internal", "Attacker");
        string victimEmail = await EnsureEndUserAsync($"del.victim.{Guid.NewGuid():N}"[..22] + "@corp.internal", "Victim");
        string accompliceEmail = await EnsureEndUserAsync($"del.accom.{Guid.NewGuid():N}"[..22] + "@corp.internal", "Accomplice");

        var attackerClient = await CreateAuthenticatedClientAsync(attackerEmail);

        // Non-admin sends DelegatorId = victimEmail in request body; endpoint MUST ignore it and enforce caller identity
        var response = await attackerClient.PostAsJsonAsync("/api/delegation-rules", new
        {
            delegatorId = victimEmail,
            delegateId = accompliceEmail,
            scope = "*",
            validFrom = DateTime.UtcNow.AddHours(-1),
            validTo = DateTime.UtcNow.AddDays(2),
            reason = "Attempted spoofing"
        });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var created = await response.Content.ReadFromJsonAsync<DelegationRuleDto>();
        created.Should().NotBeNull();
        created!.DelegatorId.Should().Be(attackerEmail);
        created.DelegatorId.Should().NotBe(victimEmail);

        // Cleanup
        await attackerClient.DeleteAsync($"/api/delegation-rules/{created.Id}");
    }

    [Fact]
    public void ProductionStartupGuard_ThrowsWhenDefaultJwtSecretIsUsedInProduction()
    {
        using var prodFactory = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder =>
            {
                builder.UseEnvironment("Production");
                builder.UseSetting("Jwt:SecretKey", "WorkflowEngine_SuperSecretSecurityKey_AtLeast32BytesLong!");
            });

        Action act = () => _ = prodFactory.Services;

        act.Should().Throw<InvalidOperationException>()
            .WithMessage("*Jwt:SecretKey*");
    }
}
