using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using WorkflowEngine.Api.Endpoints;
using WorkflowEngine.Infrastructure.Persistence;
using Xunit;

namespace WorkflowEngine.Api.IntegrationTests.Endpoints;

public class DesignerRoleAuthorizationTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public DesignerRoleAuthorizationTests(TestWebApplicationFactory factory)
    {
        _factory = factory;
    }

    private async Task<HttpClient> CreateDesignerClientAsync()
    {
        var client = _factory.CreateClient();
        var loginRes = await client.PostAsJsonAsync(
            "/api/auth/login",
            new LoginRequest("designer@tamam.local", DatabaseInitializer.DefaultSeedPassword));
        loginRes.StatusCode.Should().Be(HttpStatusCode.OK);

        var body = await loginRes.Content.ReadFromJsonAsync<LoginResponse>();
        body.Should().NotBeNull();
        body!.Role.Should().Be("Designer");

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", body.Token);
        return client;
    }

    [Fact]
    public async Task Designer_CanCreateWorkflowDefinition_ButReceives403OnUsersAndSettings()
    {
        var client = await CreateDesignerClientAsync();

        string workflowKey = $"wf-designer-{Guid.NewGuid():N}"[..24];
        const string graphJson = """
        {
          "version": "1.0",
          "nodes": [
            { "id": "start-1", "type": "trigger", "position": { "x": 0, "y": 0 }, "data": { "nodeType": "trigger", "label": "Start" } },
            { "id": "end-1", "type": "end", "position": { "x": 200, "y": 0 }, "data": { "nodeType": "end", "label": "End", "endData": { "status": "completed" } } }
          ],
          "edges": [
            { "id": "e1", "source": "start-1", "target": "end-1" }
          ]
        }
        """;

        var createWorkflowRes = await client.PostAsJsonAsync("/api/definitions", new
        {
            workflowKey,
            name = "Designer Created Workflow",
            graphJson,
            createdBy = "designer@tamam.local",
            category = "Design"
        });

        createWorkflowRes.StatusCode.Should().BeOneOf(HttpStatusCode.Created, HttpStatusCode.OK);

        var getUsersRes = await client.GetAsync("/api/users");
        getUsersRes.StatusCode.Should().Be(HttpStatusCode.Forbidden);

        var createUserRes = await client.PostAsJsonAsync("/api/users", new
        {
            name = "Blocked User",
            email = $"blocked.{Guid.NewGuid():N}@enterprise.internal",
            role = "End User",
            password = "StrongPass123!"
        });
        createUserRes.StatusCode.Should().Be(HttpStatusCode.Forbidden);

        var getSettingsRes = await client.GetAsync("/api/settings");
        getSettingsRes.StatusCode.Should().Be(HttpStatusCode.Forbidden);

        var updateSettingsRes = await client.PutAsJsonAsync("/api/settings", new
        {
            organizationName = "Unauthorized Change"
        });
        updateSettingsRes.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }
}
