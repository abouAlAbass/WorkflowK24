using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using FluentAssertions;
using Microsoft.Extensions.DependencyInjection;
using WorkflowEngine.Api.Endpoints;
using WorkflowEngine.Application.Features.Definitions.DTOs;
using WorkflowEngine.Application.Features.Instances.DTOs;
using WorkflowEngine.Application.Services;
using WorkflowEngine.Domain.Enums;
using WorkflowEngine.Domain.Repositories;
using WorkflowEngine.Infrastructure.Persistence;
using Xunit;

namespace WorkflowEngine.Api.IntegrationTests.Endpoints;

public class TimersVariablesAndTriggersTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public TimersVariablesAndTriggersTests(TestWebApplicationFactory factory)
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

    private static string ComputeHmacSha256Header(string secret, string rawBody)
    {
        byte[] key = Encoding.UTF8.GetBytes(secret);
        byte[] data = Encoding.UTF8.GetBytes(rawBody);
        byte[] hash = HMACSHA256.HashData(key, data);
        return $"sha256={Convert.ToHexString(hash).ToLowerInvariant()}";
    }

    [Fact]
    public async Task SetVariableNode_ComputesValuesSafely_AndPersistsInInstanceVariables()
    {
        var client = await CreateAuthenticatedClientAsync();
        string workflowKey = $"wf-setvar-{Guid.NewGuid():N}"[..24];

        string graphJson = """
        {
          "id": "wf-setvar",
          "name": "Set Variable Test",
          "version": "1.0",
          "nodes": [
            {
              "id": "start-1",
              "type": "trigger",
              "position": { "x": 0, "y": 0 },
              "data": { "nodeType": "trigger", "label": "Start" }
            },
            {
              "id": "setvar-1",
              "type": "setVariable",
              "position": { "x": 200, "y": 0 },
              "data": {
                "nodeType": "setVariable",
                "label": "Compute Invoice Fields",
                "setVariableData": {
                  "assignments": [
                    { "targetVar": "totalWithTax", "expression": "{{vars.amount}} * 1.2 + 10" },
                    { "targetVar": "invoiceCode", "expression": "'INV-' + {{vars.orderId}}" },
                    { "targetVar": "followUpDate", "expression": "addDays(now(), 3)" }
                  ]
                }
              }
            },
            {
              "id": "end-1",
              "type": "end",
              "position": { "x": 400, "y": 0 },
              "data": { "nodeType": "end", "label": "Done", "endData": { "status": "completed", "message": "OK" } }
            }
          ],
          "edges": [
            { "id": "e1", "source": "start-1", "target": "setvar-1" },
            { "id": "e2", "source": "setvar-1", "target": "end-1" }
          ]
        }
        """;

        var defRes = await client.PostAsJsonAsync("/api/definitions", new
        {
            workflowKey,
            name = "Set Variable Test",
            graphJson,
            createdBy = "adel.sebti@corp.internal"
        });
        defRes.StatusCode.Should().Be(HttpStatusCode.Created);

        var beforeStart = DateTime.UtcNow;
        var startRes = await client.PostAsJsonAsync("/api/instances/start", new
        {
            workflowKey,
            initiatorId = "adel.sebti@corp.internal",
            triggerVariables = new Dictionary<string, object>
            {
                ["amount"] = 100,
                ["orderId"] = "2026-42"
            }
        });
        startRes.StatusCode.Should().BeOneOf(HttpStatusCode.OK, HttpStatusCode.Accepted);
        var started = await startRes.Content.ReadFromJsonAsync<WorkflowInstanceStartedResult>();
        started.Should().NotBeNull();
        started!.Status.Should().Be("Completed");

        var flowRes = await client.GetAsync($"/api/instances/{started.InstanceId}/flow");
        flowRes.StatusCode.Should().Be(HttpStatusCode.OK);
        using var flowDoc = JsonDocument.Parse(await flowRes.Content.ReadAsStringAsync());
        var root = flowDoc.RootElement;

        var vars = root.GetProperty("variables");
        vars.GetProperty("totalWithTax").GetDecimal().Should().Be(130m);
        vars.GetProperty("invoiceCode").GetString().Should().Be("INV-2026-42");

        var followUpIso = vars.GetProperty("followUpDate").GetString();
        DateTime.TryParse(followUpIso, out var followUpDate).Should().BeTrue();
        followUpDate.ToUniversalTime().Should().BeCloseTo(beforeStart.AddDays(3), TimeSpan.FromMinutes(2));

        var nodes = root.GetProperty("nodes").EnumerateArray().ToList();
        nodes.Should().Contain(n =>
            n.GetProperty("nodeId").GetString() == "setvar-1" &&
            n.GetProperty("status").GetString() == "Completed");

        var timeline = root.GetProperty("timeline").EnumerateArray().ToList();
        timeline.Should().Contain(e =>
            e.GetProperty("type").GetString() == "Node.VariablesSet" &&
            e.GetProperty("nodeId").GetString() == "setvar-1");
    }

    [Fact]
    public async Task TimerNode_TransitionsToWaiting_AndResumesAutomaticallyWhenDue()
    {
        var client = await CreateAuthenticatedClientAsync();
        string workflowKey = $"wf-timer-{Guid.NewGuid():N}"[..24];

        string graphJson = """
        {
          "id": "wf-timer",
          "name": "Timer Wait Test",
          "version": "1.0",
          "nodes": [
            {
              "id": "start-1",
              "type": "trigger",
              "position": { "x": 0, "y": 0 },
              "data": { "nodeType": "trigger", "label": "Start" }
            },
            {
              "id": "timer-1",
              "type": "timer",
              "position": { "x": 200, "y": 0 },
              "data": {
                "nodeType": "timer",
                "label": "Wait 2 Seconds",
                "timerData": { "mode": "delay", "delaySeconds": 2 }
              }
            },
            {
              "id": "setvar-after",
              "type": "setVariable",
              "position": { "x": 400, "y": 0 },
              "data": {
                "nodeType": "setVariable",
                "label": "Mark Resumed",
                "setVariableData": {
                  "assignments": [
                    { "targetVar": "timerResumed", "expression": "'yes'" }
                  ]
                }
              }
            },
            {
              "id": "end-1",
              "type": "end",
              "position": { "x": 600, "y": 0 },
              "data": { "nodeType": "end", "label": "Done", "endData": { "status": "completed", "message": "OK" } }
            }
          ],
          "edges": [
            { "id": "e1", "source": "start-1", "target": "timer-1" },
            { "id": "e2", "source": "timer-1", "target": "setvar-after" },
            { "id": "e3", "source": "setvar-after", "target": "end-1" }
          ]
        }
        """;

        var defRes = await client.PostAsJsonAsync("/api/definitions", new
        {
            workflowKey,
            name = "Timer Wait Test",
            graphJson,
            createdBy = "adel.sebti@corp.internal"
        });
        defRes.StatusCode.Should().Be(HttpStatusCode.Created);

        var startRes = await client.PostAsJsonAsync("/api/instances/start", new
        {
            workflowKey,
            initiatorId = "adel.sebti@corp.internal"
        });
        startRes.StatusCode.Should().BeOneOf(HttpStatusCode.OK, HttpStatusCode.Accepted);
        var started = await startRes.Content.ReadFromJsonAsync<WorkflowInstanceStartedResult>();
        started.Should().NotBeNull();
        started!.Status.Should().Be("Waiting");

        using (var scope = _factory.Services.CreateScope())
        {
            var repo = scope.ServiceProvider.GetRequiredService<IWorkflowInstanceRepository>();
            var waitingInstance = await repo.GetByIdWithDetailsAsync(started.InstanceId);
            waitingInstance.Should().NotBeNull();
            waitingInstance!.Status.Should().Be(WorkflowStatus.Waiting);
            waitingInstance.WaitingNodeId.Should().Be("timer-1");
            waitingInstance.WakeUpAt.Should().NotBeNull();
        }

        // Trigger due timer processing as if 10 seconds have elapsed
        using (var scope = _factory.Services.CreateScope())
        {
            var timerService = scope.ServiceProvider.GetRequiredService<ITimerResumeService>();
            var batch = await timerService.ProcessDueTimersAsync(DateTime.UtcNow.AddSeconds(10));
            batch.ResumedInstanceIds.Should().Contain(started.InstanceId);
        }

        var flowRes = await client.GetAsync($"/api/instances/{started.InstanceId}/flow");
        flowRes.StatusCode.Should().Be(HttpStatusCode.OK);
        using var flowDoc = JsonDocument.Parse(await flowRes.Content.ReadAsStringAsync());
        var root = flowDoc.RootElement;

        root.GetProperty("instance").GetProperty("status").GetString().Should().Be("Completed");
        root.GetProperty("variables").GetProperty("timerResumed").GetString().Should().Be("yes");

        var timeline = root.GetProperty("timeline").EnumerateArray().ToList();
        timeline.Should().Contain(e => e.GetProperty("type").GetString() == "Instance.TimerScheduled");
        timeline.Should().Contain(e => e.GetProperty("type").GetString() == "Instance.TimerResumed");
    }

    [Fact]
    public async Task TimerNode_DoesNotResumeWhileInstanceIsSuspended()
    {
        var client = await CreateAuthenticatedClientAsync();
        string workflowKey = $"wf-timersusp-{Guid.NewGuid():N}"[..24];

        string graphJson = """
        {
          "id": "wf-timersusp",
          "name": "Timer Suspended Test",
          "version": "1.0",
          "nodes": [
            { "id": "start-1", "type": "trigger", "position": { "x": 0, "y": 0 }, "data": { "nodeType": "trigger", "label": "Start" } },
            { "id": "timer-1", "type": "timer", "position": { "x": 200, "y": 0 }, "data": { "nodeType": "timer", "label": "Wait", "timerData": { "mode": "delay", "delaySeconds": 60 } } },
            { "id": "end-1", "type": "end", "position": { "x": 400, "y": 0 }, "data": { "nodeType": "end", "label": "Done", "endData": { "status": "completed", "message": "OK" } } }
          ],
          "edges": [
            { "id": "e1", "source": "start-1", "target": "timer-1" },
            { "id": "e2", "source": "timer-1", "target": "end-1" }
          ]
        }
        """;

        var defRes = await client.PostAsJsonAsync("/api/definitions", new
        {
            workflowKey,
            name = "Timer Suspended Test",
            graphJson,
            createdBy = "adel.sebti@corp.internal"
        });
        defRes.StatusCode.Should().Be(HttpStatusCode.Created);

        var startRes = await client.PostAsJsonAsync("/api/instances/start", new
        {
            workflowKey,
            initiatorId = "adel.sebti@corp.internal"
        });
        startRes.StatusCode.Should().BeOneOf(HttpStatusCode.OK, HttpStatusCode.Accepted);
        var started = await startRes.Content.ReadFromJsonAsync<WorkflowInstanceStartedResult>();
        started!.Status.Should().Be("Waiting");

        // Suspend the waiting instance
        var suspendCmdId = Guid.NewGuid();
        var suspendReq = new HttpRequestMessage(HttpMethod.Post, $"/api/instances/{started.InstanceId}/commands/suspend")
        {
            Content = JsonContent.Create(new { commandId = suspendCmdId, reason = "Maintenance window" })
        };
        suspendReq.Headers.Add("Idempotency-Key", suspendCmdId.ToString());
        var suspendRes = await client.SendAsync(suspendReq);
        suspendRes.StatusCode.Should().Be(HttpStatusCode.OK);

        // Even well past WakeUpAt, TimerResumeService must ignore Suspended instances
        using (var scope = _factory.Services.CreateScope())
        {
            var timerService = scope.ServiceProvider.GetRequiredService<ITimerResumeService>();
            var batch = await timerService.ProcessDueTimersAsync(DateTime.UtcNow.AddMinutes(10));
            batch.ResumedInstanceIds.Should().NotContain(started.InstanceId);

            var repo = scope.ServiceProvider.GetRequiredService<IWorkflowInstanceRepository>();
            var stillSuspended = await repo.GetByIdAsync(started.InstanceId);
            stillSuspended!.Status.Should().Be(WorkflowStatus.Suspended);
        }

        // Resume instance -> returns to Waiting -> now timer worker can complete it
        var resumeCmdId = Guid.NewGuid();
        var resumeReq = new HttpRequestMessage(HttpMethod.Post, $"/api/instances/{started.InstanceId}/commands/resume")
        {
            Content = JsonContent.Create(new { commandId = resumeCmdId })
        };
        resumeReq.Headers.Add("Idempotency-Key", resumeCmdId.ToString());
        var resumeRes = await client.SendAsync(resumeReq);
        resumeRes.StatusCode.Should().Be(HttpStatusCode.OK);

        using (var scope = _factory.Services.CreateScope())
        {
            var timerService = scope.ServiceProvider.GetRequiredService<ITimerResumeService>();
            var batch = await timerService.ProcessDueTimersAsync(DateTime.UtcNow.AddMinutes(10));
            batch.ResumedInstanceIds.Should().Contain(started.InstanceId);

            var repo = scope.ServiceProvider.GetRequiredService<IWorkflowInstanceRepository>();
            var completed = await repo.GetByIdAsync(started.InstanceId);
            completed!.Status.Should().Be(WorkflowStatus.Completed);
        }
    }

    [Fact]
    public async Task WebhookEndpoint_ValidatesHmacSignature_EnforcesReplayProtection_AndStartsInstance()
    {
        var adminClient = await CreateAuthenticatedClientAsync();
        string workflowKey = $"wf-hook-{Guid.NewGuid():N}"[..24];

        string graphJson = """
        {
          "id": "wf-hook",
          "name": "Webhook Triggered Workflow",
          "version": "1.0",
          "nodes": [
            {
              "id": "start-1",
              "type": "trigger",
              "position": { "x": 0, "y": 0 },
              "data": {
                "nodeType": "trigger",
                "label": "Webhook Start",
                "triggerData": { "triggerType": "webhook", "eventName": "Order_Created", "webhookEnabled": true }
              }
            },
            {
              "id": "setvar-1",
              "type": "setVariable",
              "position": { "x": 200, "y": 0 },
              "data": {
                "nodeType": "setVariable",
                "label": "Extract Order Ref",
                "setVariableData": {
                  "assignments": [
                    { "targetVar": "extractedOrder", "expression": "{{vars.webhookPayload.orderRef}}" }
                  ]
                }
              }
            },
            { "id": "end-1", "type": "end", "position": { "x": 400, "y": 0 }, "data": { "nodeType": "end", "label": "Done", "endData": { "status": "completed", "message": "OK" } } }
          ],
          "edges": [
            { "id": "e1", "source": "start-1", "target": "setvar-1" },
            { "id": "e2", "source": "setvar-1", "target": "end-1" }
          ]
        }
        """;

        var defRes = await adminClient.PostAsJsonAsync("/api/definitions", new
        {
            workflowKey,
            name = "Webhook Triggered Workflow",
            graphJson,
            createdBy = "adel.sebti@corp.internal"
        });
        defRes.StatusCode.Should().Be(HttpStatusCode.Created);

        var rotateRes = await adminClient.PostAsync($"/api/definitions/{workflowKey}/webhook-secret/rotate", null);
        rotateRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var rotated = await rotateRes.Content.ReadFromJsonAsync<WebhookSecretRotatedResult>();
        rotated.Should().NotBeNull();
        rotated!.Secret.Should().NotBeNullOrWhiteSpace();

        // Anonymous client (no JWT) calling /api/webhooks/{workflowKey}
        var anonClient = _factory.CreateClient();
        string rawPayload = """{"orderRef":"ORD-9981","amount":250}""";
        string deliveryId = $"del-{Guid.NewGuid():N}";

        // 1. Missing signature -> 401
        var missingSigReq = new HttpRequestMessage(HttpMethod.Post, $"/api/webhooks/{workflowKey}")
        {
            Content = new StringContent(rawPayload, Encoding.UTF8, "application/json")
        };
        var missingSigRes = await anonClient.SendAsync(missingSigReq);
        missingSigRes.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        // 2. Invalid signature -> 401
        var badSigReq = new HttpRequestMessage(HttpMethod.Post, $"/api/webhooks/{workflowKey}")
        {
            Content = new StringContent(rawPayload, Encoding.UTF8, "application/json")
        };
        badSigReq.Headers.Add("X-Tamam-Signature", "sha256=" + new string('0', 64));
        badSigReq.Headers.Add("X-Tamam-Delivery-Id", deliveryId);
        var badSigRes = await anonClient.SendAsync(badSigReq);
        badSigRes.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        // 3. Valid HMAC signature -> 202 Accepted & starts instance with vars.webhookPayload
        string validSignature = ComputeHmacSha256Header(rotated.Secret, rawPayload);
        var validReq = new HttpRequestMessage(HttpMethod.Post, $"/api/webhooks/{workflowKey}")
        {
            Content = new StringContent(rawPayload, Encoding.UTF8, "application/json")
        };
        validReq.Headers.Add("X-Tamam-Signature", validSignature);
        validReq.Headers.Add("X-Tamam-Delivery-Id", deliveryId);
        var validRes = await anonClient.SendAsync(validReq);
        validRes.StatusCode.Should().Be(HttpStatusCode.Accepted);
        var firstDelivery = await validRes.Content.ReadFromJsonAsync<WebhookTriggerResult>();
        firstDelivery.Should().NotBeNull();
        firstDelivery!.Replayed.Should().BeFalse();
        firstDelivery.InstanceId.Should().NotBeNullOrWhiteSpace();

        // Verify vars.webhookPayload and extractedOrder on the created instance
        var flowRes = await adminClient.GetAsync($"/api/instances/{firstDelivery.InstanceId}/flow");
        flowRes.StatusCode.Should().Be(HttpStatusCode.OK);
        using var flowDoc = JsonDocument.Parse(await flowRes.Content.ReadAsStringAsync());
        var vars = flowDoc.RootElement.GetProperty("variables");
        vars.GetProperty("webhookPayload").GetProperty("orderRef").GetString().Should().Be("ORD-9981");
        vars.GetProperty("extractedOrder").GetString().Should().Be("ORD-9981");

        // 4. Replay same X-Tamam-Delivery-Id -> idempotent 200 OK with same InstanceId, no duplicate
        var replayReq = new HttpRequestMessage(HttpMethod.Post, $"/api/webhooks/{workflowKey}")
        {
            Content = new StringContent(rawPayload, Encoding.UTF8, "application/json")
        };
        replayReq.Headers.Add("X-Tamam-Signature", validSignature);
        replayReq.Headers.Add("X-Tamam-Delivery-Id", deliveryId);
        var replayRes = await anonClient.SendAsync(replayReq);
        replayRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var replayBody = await replayRes.Content.ReadFromJsonAsync<WebhookTriggerResult>();
        replayBody.Should().NotBeNull();
        replayBody!.Replayed.Should().BeTrue();
        replayBody.InstanceId.Should().Be(firstDelivery.InstanceId);
    }

    [Fact]
    public async Task CronScheduler_TriggersPublishedWorkflowOncePerScheduleWindow()
    {
        var client = await CreateAuthenticatedClientAsync();
        string workflowKey = $"wf-cron-{Guid.NewGuid():N}"[..24];

        string graphJson = """
        {
          "id": "wf-cron",
          "name": "Scheduled CRON Workflow",
          "version": "1.0",
          "nodes": [
            {
              "id": "start-1",
              "type": "trigger",
              "position": { "x": 0, "y": 0 },
              "data": {
                "nodeType": "trigger",
                "label": "Every 5 Minutes",
                "triggerData": { "triggerType": "cron", "eventName": "Cron_Tick", "cronExpression": "*/5 * * * *" }
              }
            },
            { "id": "end-1", "type": "end", "position": { "x": 200, "y": 0 }, "data": { "nodeType": "end", "label": "Done", "endData": { "status": "completed", "message": "OK" } } }
          ],
          "edges": [
            { "id": "e1", "source": "start-1", "target": "end-1" }
          ]
        }
        """;

        var defRes = await client.PostAsJsonAsync("/api/definitions", new
        {
            workflowKey,
            name = "Scheduled CRON Workflow",
            graphJson,
            createdBy = "adel.sebti@corp.internal"
        });
        defRes.StatusCode.Should().Be(HttpStatusCode.Created);

        var window1Tick1 = new DateTime(2026, 11, 28, 10, 5, 10, DateTimeKind.Utc);
        var window1Tick2 = new DateTime(2026, 11, 28, 10, 5, 45, DateTimeKind.Utc);
        var window2Tick1 = new DateTime(2026, 11, 28, 10, 10, 5, DateTimeKind.Utc);

        using (var scope = _factory.Services.CreateScope())
        {
            var cronService = scope.ServiceProvider.GetRequiredService<ICronTriggerService>();

            // First tick in 10:05 window -> triggers once
            var firstEval = await cronService.EvaluateAndTriggerDueWorkflowsAsync(window1Tick1);
            firstEval.TriggeredWorkflowKeys.Should().Contain(workflowKey);

            // Second tick in the SAME 10:05 window -> must NOT trigger again
            var duplicateEval = await cronService.EvaluateAndTriggerDueWorkflowsAsync(window1Tick2);
            duplicateEval.TriggeredWorkflowKeys.Should().NotContain(workflowKey);

            // Next 10:10 schedule window -> triggers once again
            var nextWindowEval = await cronService.EvaluateAndTriggerDueWorkflowsAsync(window2Tick1);
            nextWindowEval.TriggeredWorkflowKeys.Should().Contain(workflowKey);
        }
    }
}
