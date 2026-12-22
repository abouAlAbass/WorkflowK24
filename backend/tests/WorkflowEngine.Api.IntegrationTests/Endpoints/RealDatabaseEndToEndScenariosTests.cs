using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using WorkflowEngine.Api.Endpoints;
using WorkflowEngine.Application.Features.Instances.DTOs;
using WorkflowEngine.Application.Features.Packages.DTOs;
using WorkflowEngine.Application.Services;
using WorkflowEngine.Application.Features.SmartForms.DTOs;
using WorkflowEngine.Application.Features.Tasks.DTOs;
using WorkflowEngine.Domain.Entities;
using WorkflowEngine.Domain.Security;
using WorkflowEngine.Infrastructure.Persistence;
using Xunit;

namespace WorkflowEngine.Api.IntegrationTests.Endpoints;

/// <summary>
/// Full end-to-end enterprise business scenarios running against a real PostgreSQL database
/// (uses <c>TAMAM_TEST_POSTGRES_CS</c> against the VPS PostgreSQL server via isolated temporary DBs,
/// or falls back to Testcontainers PostgreSQL in CI).
/// </summary>
[Trait("Category", "E2E")]
public class RealDatabaseEndToEndScenariosTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public RealDatabaseEndToEndScenariosTests(TestWebApplicationFactory factory)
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
        body!.Token.Should().NotBeNullOrWhiteSpace();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", body.Token);
        return client;
    }

    private async Task<string> EnsureUserAsync(string email, string name, string role, string group)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<WorkflowEngineDbContext>();
        var normalized = email.ToLowerInvariant();
        if (!await db.SystemUsers.AnyAsync(u => u.Email == normalized))
        {
            db.SystemUsers.Add(new SystemUser(
                $"usr-e2e-{Guid.NewGuid():N}"[..24],
                name,
                normalized,
                role,
                group,
                "Active",
                "/avatars/user-2.svg",
                PasswordHasher.HashPassword(DatabaseInitializer.DefaultSeedPassword)));
            await db.SaveChangesAsync();
        }
        return normalized;
    }

    private static string CapexMultiStepGraphJson(string wfKey, string financeEmail, string cfoEmail) => $$"""
    {
      "id": "{{wfKey}}",
      "name": "CAPEX Purchase Request (Algeria)",
      "version": "1.0",
      "nodes": [
        {
          "id": "trig-start",
          "type": "trigger",
          "position": { "x": 0, "y": 0 },
          "data": { "nodeType": "trigger", "label": "Demande CAPEX soumise" }
        },
        {
          "id": "dec-threshold",
          "type": "decision",
          "position": { "x": 200, "y": 0 },
          "data": {
            "nodeType": "decision",
            "label": "Montant >= 500k DZD",
            "decisionData": {
              "logicOperator": "AND",
              "conditions": [
                { "field": "AmountDzd", "operator": "greaterThanOrEqual", "value": "500000" }
              ]
            }
          }
        },
        {
          "id": "appr-finance",
          "type": "approval",
          "position": { "x": 420, "y": -80 },
          "data": {
            "nodeType": "approval",
            "label": "Validation Direction Financière",
            "approvalData": {
              "assignmentType": "user",
              "assignee": "{{financeEmail}}",
              "outcomes": [
                { "id": "approve", "label": "Approuver", "color": "#059669" },
                { "id": "reject", "label": "Rejeter", "color": "#DC2626" }
              ],
              "dueDateDays": 2,
              "formId": null,
              "formMode": "readonly"
            }
          }
        },
        {
          "id": "appr-cfo",
          "type": "approval",
          "position": { "x": 660, "y": -80 },
          "data": {
            "nodeType": "approval",
            "label": "Validation DG / CFO",
            "approvalData": {
              "assignmentType": "user",
              "assignee": "{{cfoEmail}}",
              "outcomes": [
                { "id": "approve", "label": "Valider CAPEX", "color": "#059669" },
                { "id": "reject", "label": "Refuser", "color": "#DC2626" }
              ],
              "dueDateDays": 3,
              "formId": null,
              "formMode": "readonly"
            }
          }
        },
        {
          "id": "end-approved",
          "type": "end",
          "position": { "x": 900, "y": 0 },
          "data": { "nodeType": "end", "label": "Demande Approuvée", "endData": { "status": "completed", "message": "CAPEX approuvé" } }
        }
      ],
      "edges": [
        { "id": "e1", "source": "trig-start", "target": "dec-threshold" },
        { "id": "e2", "source": "dec-threshold", "target": "appr-finance", "sourceHandle": "true" },
        { "id": "e3", "source": "dec-threshold", "target": "end-approved", "sourceHandle": "false" },
        { "id": "e4", "source": "appr-finance", "target": "appr-cfo", "sourceHandle": "approve" },
        { "id": "e5", "source": "appr-cfo", "target": "end-approved", "sourceHandle": "approve" }
      ]
    }
    """;

    [Fact]
    public async Task CapexPurchaseRequest_EndToEnd_SmartObjectFormSubmissionDecisionMultiApprovalAndAudit()
    {
        var adminClient = await CreateAuthenticatedClientAsync();
        var financeEmail = await EnsureUserAsync("nadia.benali@tamam.dz", "Nadia Benali", "End User", "Finance");
        var cfoEmail = await EnsureUserAsync("karim.mansouri@tamam.dz", "Karim Mansouri", "End User", "Executive");

        var suffix = Guid.NewGuid().ToString("N")[..8];
        var soId = $"so-capex-{suffix}";
        var formId = $"form-capex-{suffix}";
        var wfKey = $"wf-capex-{suffix}";

        // 1. Create & publish SmartObject in PostgreSQL
        var createSoRes = await adminClient.PostAsJsonAsync("/api/smartobjects", new
        {
            id = soId,
            name = $"CapexRequest_{suffix}",
            displayName = "Demande d'Achat CAPEX",
            description = "E2E real-database SmartObject for CAPEX requests",
            category = "Finance",
            fields = new object[]
            {
                new { name = "RequestCode", displayName = "Code Demande", type = "Text", required = true, isPrimaryKey = true },
                new { name = "Department", displayName = "Direction", type = "Text", required = true },
                new { name = "Supplier", displayName = "Fournisseur", type = "Text", required = true },
                new { name = "AmountDzd", displayName = "Montant (DZD)", type = "Number", required = true }
            }
        });
        createSoRes.StatusCode.Should().Be(HttpStatusCode.Created);

        var pubSoRes = await adminClient.PostAsync($"/api/smartobjects/{soId}/publish", null);
        pubSoRes.StatusCode.Should().Be(HttpStatusCode.OK);

        // 2. Create multi-step workflow definition
        var createDefRes = await adminClient.PostAsJsonAsync("/api/definitions", new
        {
            workflowKey = wfKey,
            name = "Validation Achat CAPEX Algérie",
            graphJson = CapexMultiStepGraphJson(wfKey, financeEmail, cfoEmail),
            createdBy = "adel.sebti@corp.internal",
            category = "Finance"
        });
        createDefRes.StatusCode.Should().Be(HttpStatusCode.Created);

        // 3. Create & publish SmartForm linked to SmartObject + Workflow
        var createFormRes = await adminClient.PostAsJsonAsync("/api/smartforms", new
        {
            id = formId,
            name = $"CapexForm_{suffix}",
            title = "Formulaire Demande CAPEX",
            description = "Soumission de demande d'investissement",
            category = "Finance",
            linkedSmartObjectId = soId,
            linkedWorkflowKey = wfKey,
            status = "Draft",
            fields = new object[]
            {
                new { id = "f-code", name = "RequestCode", label = "Code Demande", type = "text", required = true },
                new { id = "f-dept", name = "Department", label = "Direction", type = "text", required = true },
                new { id = "f-sup", name = "Supplier", label = "Fournisseur", type = "text", required = true },
                new { id = "f-amt", name = "AmountDzd", label = "Montant (DZD)", type = "number", required = true }
            }
        });
        createFormRes.StatusCode.Should().Be(HttpStatusCode.Created);

        var pubFormRes = await adminClient.PostAsync($"/api/smartforms/{formId}/publish", null);
        pubFormRes.StatusCode.Should().Be(HttpStatusCode.OK);

        // 4. Submit realistic Algerian CAPEX payload with Idempotency-Key
        var idempotencyKey = Guid.NewGuid().ToString();
        var payload = new
        {
            RequestCode = $"CAPEX-2026-{suffix.ToUpperInvariant()}",
            Department = "DSI — Infrastructure",
            Supplier = "Algérie Télécom Entreprise",
            AmountDzd = 750000
        };

        using var submitReq = new HttpRequestMessage(HttpMethod.Post, $"/api/smartforms/{formId}/submit")
        {
            Content = JsonContent.Create(new { data = payload, startLinkedWorkflow = true })
        };
        submitReq.Headers.Add("Idempotency-Key", idempotencyKey);

        var submitRes = await adminClient.SendAsync(submitReq);
        submitRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var submission = await submitRes.Content.ReadFromJsonAsync<SmartFormSubmissionDto>();
        submission.Should().NotBeNull();
        submission!.LinkedInstanceId.Should().NotBeNullOrWhiteSpace();
        var instanceId = submission.LinkedInstanceId!;

        // 5. Idempotency replay returns the exact same submission & instance without duplicating DB rows
        using var replayReq = new HttpRequestMessage(HttpMethod.Post, $"/api/smartforms/{formId}/submit")
        {
            Content = JsonContent.Create(new { data = payload, startLinkedWorkflow = true })
        };
        replayReq.Headers.Add("Idempotency-Key", idempotencyKey);

        var replayRes = await adminClient.SendAsync(replayReq);
        replayRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var replayed = await replayRes.Content.ReadFromJsonAsync<SmartFormSubmissionDto>();
        replayed!.Id.Should().Be(submission.Id);
        replayed.LinkedInstanceId.Should().Be(instanceId);

        // Verify SmartObject record persisted in PostgreSQL JSONB
        var recordsRes = await adminClient.GetAsync($"/api/smartobjects/{soId}/records");
        recordsRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var recordsJson = await recordsRes.Content.ReadAsStringAsync();
        recordsJson.Should().Contain("Algérie Télécom Entreprise");
        recordsJson.Should().Contain("750000");

        // 6. Step 1 Approval: Finance Director approves
        var financeClient = await CreateAuthenticatedClientAsync(financeEmail);
        var financeTasksRes = await financeClient.GetAsync($"/api/tasks/instance/{instanceId}");
        financeTasksRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var financeTasks = await financeTasksRes.Content.ReadFromJsonAsync<List<WorkflowTaskDto>>();
        financeTasks.Should().ContainSingle(t => t.Status == "Pending" && t.AssigneeId == financeEmail);

        var financeTask = financeTasks!.Single();
        var completeFinanceRes = await financeClient.PostAsJsonAsync($"/api/tasks/{financeTask.TaskId}/complete", new
        {
            outcome = "approve",
            comments = "Budget CAPEX DSI vérifié et conforme."
        });
        completeFinanceRes.StatusCode.Should().Be(HttpStatusCode.OK);

        // 7. Step 2 Approval: CFO receives escalated task and approves
        var cfoClient = await CreateAuthenticatedClientAsync(cfoEmail);
        var cfoTasksRes = await cfoClient.GetAsync($"/api/tasks/instance/{instanceId}");
        cfoTasksRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var cfoTasks = await cfoTasksRes.Content.ReadFromJsonAsync<List<WorkflowTaskDto>>();
        var pendingCfoTask = cfoTasks!.Single(t => t.Status == "Pending" && t.AssigneeId == cfoEmail);

        var completeCfoRes = await cfoClient.PostAsJsonAsync($"/api/tasks/{pendingCfoTask.TaskId}/complete", new
        {
            outcome = "approve",
            comments = "Accord final DG pour lancement commande."
        });
        completeCfoRes.StatusCode.Should().Be(HttpStatusCode.OK);

        // 8. Verify final Completed state, ViewFlow, Events, and Diagnostics Timeline
        var instanceRes = await adminClient.GetAsync($"/api/instances/{instanceId}");
        instanceRes.StatusCode.Should().Be(HttpStatusCode.OK);
        using (var instanceDoc = JsonDocument.Parse(await instanceRes.Content.ReadAsStringAsync()))
        {
            instanceDoc.RootElement.GetProperty("status").GetString().Should().Be("Completed");
        }

        var flowRes = await adminClient.GetAsync($"/api/instances/{instanceId}/flow");
        flowRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var flowJson = await flowRes.Content.ReadAsStringAsync();
        flowJson.Should().Contain("dec-threshold");
        flowJson.Should().Contain("appr-finance");
        flowJson.Should().Contain("appr-cfo");
        flowJson.Should().Contain("end-approved");

        var eventsRes = await adminClient.GetAsync($"/api/instances/{instanceId}/events");
        eventsRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var eventsJson = await eventsRes.Content.ReadAsStringAsync();
        eventsJson.Should().Contain(instanceId);

        var timelineRes = await adminClient.GetAsync($"/api/diagnostics/timeline/{instanceId}");
        timelineRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var timelineJson = await timelineRes.Content.ReadAsStringAsync();
        timelineJson.Should().Contain("appr-finance");
        timelineJson.Should().Contain("appr-cfo");
    }

    [Fact]
    public async Task OutOfOfficeDelegation_SuspendResume_AndCompletion_EndToEnd()
    {
        var adminClient = await CreateAuthenticatedClientAsync();
        var managerEmail = await EnsureUserAsync("yasmine.khelifi@tamam.dz", "Yasmine Khelifi", "End User", "Operations");
        var delegateEmail = await EnsureUserAsync("samir.bouzid@tamam.dz", "Samir Bouzid", "End User", "Operations");

        var suffix = Guid.NewGuid().ToString("N")[..8];
        var wfKey = $"wf-ooo-{suffix}";

        string graphJson = $$"""
        {
          "id": "{{wfKey}}",
          "name": "Validation Congé / Mission",
          "version": "1.0",
          "nodes": [
            { "id": "trig-1", "type": "trigger", "position": { "x": 0, "y": 0 }, "data": { "nodeType": "trigger", "label": "Start" } },
            {
              "id": "appr-mgr",
              "type": "approval",
              "position": { "x": 200, "y": 0 },
              "data": {
                "nodeType": "approval",
                "label": "Validation Manager",
                "approvalData": {
                  "assignmentType": "user",
                  "assignee": "{{managerEmail}}",
                  "outcomes": [
                    { "id": "approve", "label": "Approuver", "color": "#059669" },
                    { "id": "reject", "label": "Rejeter", "color": "#DC2626" }
                  ],
                  "dueDateDays": 2
                }
              }
            },
            { "id": "end-1", "type": "end", "position": { "x": 400, "y": 0 }, "data": { "nodeType": "end", "label": "Terminé", "endData": { "status": "completed" } } }
          ],
          "edges": [
            { "id": "e1", "source": "trig-1", "target": "appr-mgr" },
            { "id": "e2", "source": "appr-mgr", "target": "end-1", "sourceHandle": "approve" }
          ]
        }
        """;

        (await adminClient.PostAsJsonAsync("/api/definitions", new
        {
            workflowKey = wfKey,
            name = "Validation Mission E2E",
            graphJson,
            createdBy = "adel.sebti@corp.internal",
            category = "HR"
        })).StatusCode.Should().Be(HttpStatusCode.Created);

        // 1. Manager configures active Out-of-Office delegation rule to Delegate
        var managerClient = await CreateAuthenticatedClientAsync(managerEmail);
        var createRuleRes = await managerClient.PostAsJsonAsync("/api/delegation-rules", new
        {
            delegateId = delegateEmail,
            validFrom = DateTime.UtcNow.AddHours(-1),
            validTo = DateTime.UtcNow.AddDays(5),
            scope = "*",
            reason = "Déplacement professionnel Oran"
        });
        createRuleRes.StatusCode.Should().Be(HttpStatusCode.Created);

        // 2. Start workflow instance
        var startRes = await adminClient.PostAsJsonAsync("/api/instances/start", new
        {
            workflowKey = wfKey,
            initiatorId = "adel.sebti@corp.internal",
            initialVariables = new Dictionary<string, object> { ["Destination"] = "Constantine", ["Days"] = 3 }
        });
        startRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var started = await startRes.Content.ReadFromJsonAsync<WorkflowInstanceStartedResult>();
        var instanceId = started!.InstanceId;

        // 3. Suspend instance operationally and verify task cannot be completed while suspended
        var suspendRes = await adminClient.PostAsJsonAsync($"/api/instances/{instanceId}/commands/suspend", new
        {
            commandId = Guid.NewGuid(),
            reason = "Vérification budgétaire temporaire"
        });
        suspendRes.StatusCode.Should().Be(HttpStatusCode.OK);

        var delegateClient = await CreateAuthenticatedClientAsync(delegateEmail);
        var tasksRes = await delegateClient.GetAsync($"/api/tasks/instance/{instanceId}");
        tasksRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var tasks = await tasksRes.Content.ReadFromJsonAsync<List<WorkflowTaskDto>>();
        tasks.Should().ContainSingle();
        var taskId = tasks!.Single().TaskId;

        var blockedComplete = await delegateClient.PostAsJsonAsync($"/api/tasks/{taskId}/complete", new
        {
            outcome = "approve",
            comments = "Tentative pendant suspension"
        });
        blockedComplete.StatusCode.Should().Be(HttpStatusCode.Conflict);

        // 4. Resume instance and let OOO Delegate complete the task
        var resumeRes = await adminClient.PostAsJsonAsync($"/api/instances/{instanceId}/commands/resume", new
        {
            commandId = Guid.NewGuid(),
            reason = "Vérification levée"
        });
        resumeRes.StatusCode.Should().Be(HttpStatusCode.OK);

        var completeRes = await delegateClient.PostAsJsonAsync($"/api/tasks/{taskId}/complete", new
        {
            outcome = "approve",
            comments = "Approuvé par délégation OOO"
        });
        completeRes.StatusCode.Should().Be(HttpStatusCode.OK);

        var finalInstanceRes = await adminClient.GetAsync($"/api/instances/{instanceId}");
        finalInstanceRes.StatusCode.Should().Be(HttpStatusCode.OK);
        using var finalDoc = JsonDocument.Parse(await finalInstanceRes.Content.ReadAsStringAsync());
        finalDoc.RootElement.GetProperty("status").GetString().Should().Be("Completed");
    }

    [Fact]
    public async Task PortablePackageExportAndDryRunImport_RoundTrip_SucceedsAgainstRealDatabase()
    {
        var adminClient = await CreateAuthenticatedClientAsync();
        var suffix = Guid.NewGuid().ToString("N")[..8];
        var wfKey = $"wf-pkg-e2e-{suffix}";

        string graphJson = $$"""
        {
          "id": "{{wfKey}}",
          "name": "Package E2E Workflow",
          "version": "1.0",
          "nodes": [
            { "id": "start-1", "type": "trigger", "position": { "x": 0, "y": 0 }, "data": { "nodeType": "trigger", "label": "Start" } },
            { "id": "end-1", "type": "end", "position": { "x": 250, "y": 0 }, "data": { "nodeType": "end", "label": "End", "endData": { "status": "completed" } } }
          ],
          "edges": [
            { "id": "e1", "source": "start-1", "target": "end-1" }
          ]
        }
        """;

        (await adminClient.PostAsJsonAsync("/api/definitions", new
        {
            workflowKey = wfKey,
            name = "Package E2E Workflow",
            graphJson,
            createdBy = "adel.sebti@corp.internal",
            category = "Governance"
        })).StatusCode.Should().Be(HttpStatusCode.Created);

        // 1. Export signed .tamam.json package
        var exportRes = await adminClient.PostAsJsonAsync("/api/packages/export", new ExportPackageRequest(wfKey));
        exportRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var manifest = await exportRes.Content.ReadFromJsonAsync<EnvironmentPackageManifest>(
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
        manifest.Should().NotBeNull();
        manifest!.Sha256.Should().NotBeNullOrWhiteSpace();
        EnvironmentPackageService.VerifySha256(manifest).Should().BeTrue();
        manifest.Payload.Workflow.WorkflowKey.Should().Be(wfKey);

        // 2. Dry-run import against PostgreSQL validates integrity without mutating production data
        var dryRunRes = await adminClient.PostAsJsonAsync("/api/packages/import", new ImportPackageRequest(manifest, DryRun: true));
        dryRunRes.StatusCode.Should().Be(HttpStatusCode.OK);
    }
}
