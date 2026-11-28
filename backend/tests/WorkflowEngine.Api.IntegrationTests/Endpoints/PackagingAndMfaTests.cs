using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;
using Microsoft.Extensions.DependencyInjection;
using WorkflowEngine.Api.Endpoints;
using WorkflowEngine.Application.Common.Interfaces;
using WorkflowEngine.Application.Features.Packages.DTOs;
using WorkflowEngine.Application.Services;
using WorkflowEngine.Domain.Entities;
using WorkflowEngine.Domain.Enums;
using WorkflowEngine.Domain.Repositories;
using WorkflowEngine.Domain.Security;
using WorkflowEngine.Infrastructure.Persistence;
using Xunit;

namespace WorkflowEngine.Api.IntegrationTests.Endpoints;

public class PackagingAndMfaTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public PackagingAndMfaTests(TestWebApplicationFactory factory)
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
        body!.Token.Should().NotBeNullOrWhiteSpace();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", body.Token);
        return client;
    }

    [Fact]
    public async Task ExportPackage_ContainsWorkflowFormAndSmartObjects_WithZeroConnectionSecrets()
    {
        var client = await CreateAuthenticatedClientAsync();
        string suffix = Guid.NewGuid().ToString("N")[..8];
        string connId = $"conn-pkg-{suffix}";
        string connName = $"ERP_CONN_{suffix}";
        string soId = $"so-pkg-{suffix}";
        string soName = $"Invoice_{suffix}";
        string formId = $"form-pkg-{suffix}";
        string workflowKey = $"wf-pkg-export-{suffix}";

        const string secretToken = "SUPER_SECRET_ERP_TOKEN_DO_NOT_EXPORT_999";
        const string secretRef = "env:SUPER_SECRET_REF_999";

        // 1. Seed Connection with encrypted secret + SmartObject + Published SmartForm + Workflow
        using (var scope = _factory.Services.CreateScope())
        {
            var connRepo = scope.ServiceProvider.GetRequiredService<IConnectionRepository>();
            var soRepo = scope.ServiceProvider.GetRequiredService<ISmartObjectRepository>();
            var formRepo = scope.ServiceProvider.GetRequiredService<ISmartFormRepository>();
            var defRepo = scope.ServiceProvider.GetRequiredService<IWorkflowDefinitionRepository>();
            var protector = scope.ServiceProvider.GetRequiredService<ISecretProtector>();
            var uow = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();

            string encryptedCreds = protector.Protect($"{{\"token\":\"{secretToken}\"}}", SecretPurposes.Connections);
            var connection = new Connection(
                id: connId,
                name: connName,
                baseUrl: "https://erp.example.com",
                authType: "bearer",
                secretRef: secretRef,
                allowedHostsJson: "[\"erp.example.com\"]",
                defaultHeadersJson: "{\"X-Api-Key\":\"HEADER_SECRET_999\"}",
                createdBy: "adel.sebti@corp.internal",
                serviceType: "rest",
                authMode: "static",
                secretSource: "internal_encrypted",
                encryptedCredentialsJson: encryptedCreds);
            connRepo.Add(connection);

            var smartObject = new SmartObjectEntity(
                id: soId,
                name: soName,
                displayName: $"Invoice {suffix}",
                description: "Invoice SmartObject",
                category: "Finance",
                fieldsJson: "[{\"name\":\"id\",\"type\":\"String\",\"isPrimaryKey\":true},{\"name\":\"amount\",\"type\":\"Number\"}]",
                recordsCount: 0,
                version: 1,
                status: SmartObjectStatus.Published,
                methodsJson: "[]",
                publishedBy: "adel.sebti@corp.internal",
                sourceConnectionId: connId,
                sourceEntityName: "invoices",
                primaryKeyField: "id");
            await soRepo.AddAsync(smartObject);

            var smartForm = new SmartFormEntity(
                id: formId,
                name: $"InvoiceForm_{suffix}",
                title: "Invoice Approval Form",
                description: "Form for invoice approval",
                category: "Finance",
                fieldsJson: "[{\"id\":\"f1\",\"name\":\"amount\",\"label\":\"Amount\",\"type\":\"number\"}]",
                linkedSmartObjectId: soId,
                linkedWorkflowKey: workflowKey,
                status: "Published",
                publishImmediately: true,
                publishedBy: "adel.sebti@corp.internal");
            await formRepo.AddAsync(smartForm);

            string graphJson = $$"""
            {
              "id": "{{workflowKey}}",
              "name": "Invoice Export Workflow",
              "version": "1.0",
              "nodes": [
                {
                  "id": "start-1",
                  "type": "trigger",
                  "position": { "x": 0, "y": 0 },
                  "data": { "nodeType": "trigger", "label": "Start", "triggerData": { "formId": "{{formId}}" } }
                },
                {
                  "id": "http-1",
                  "type": "http",
                  "position": { "x": 150, "y": 0 },
                  "data": { "nodeType": "http", "label": "Call ERP", "httpData": { "connectionRef": "{{connId}}", "method": "GET", "path": "/invoices" } }
                },
                {
                  "id": "so-1",
                  "type": "smartObject",
                  "position": { "x": 300, "y": 0 },
                  "data": { "nodeType": "smartObject", "label": "Load Invoice", "smartObjectData": { "smartObjectRef": "{{soName}}@1", "methodName": "list" } }
                },
                {
                  "id": "approval-1",
                  "type": "approval",
                  "position": { "x": 450, "y": 0 },
                  "data": { "nodeType": "approval", "label": "Manager Approval", "approvalData": { "formId": "{{formId}}", "assignee": "adel.sebti@corp.internal" } }
                }
              ],
              "edges": []
            }
            """;

            var def = new WorkflowDefinition(workflowKey, "Invoice Export Workflow", "adel.sebti@corp.internal", "Test export", "Finance");
            def.AddVersion(graphJson, "adel.sebti@corp.internal", "Initial published version", setActive: true);
            defRepo.Add(def);
            await uow.SaveChangesAsync();
        }

        // 2. Call POST /api/packages/export
        var exportRes = await client.PostAsJsonAsync("/api/packages/export", new ExportPackageRequest(workflowKey));
        exportRes.StatusCode.Should().Be(HttpStatusCode.OK);

        string rawJson = await exportRes.Content.ReadAsStringAsync();
        var manifest = JsonSerializer.Deserialize<EnvironmentPackageManifest>(
            rawJson,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

        manifest.Should().NotBeNull();
        manifest!.Sha256.Should().NotBeNullOrWhiteSpace();
        EnvironmentPackageService.VerifySha256(manifest).Should().BeTrue();

        manifest.Payload.Workflow.WorkflowKey.Should().Be(workflowKey);
        manifest.Payload.Forms.Should().ContainSingle(f => f.Id == formId);
        manifest.Payload.SmartObjects.Should().ContainSingle(s => s.Id == soId && s.Name == soName);
        manifest.Payload.Connections.Should().ContainSingle(c =>
            c.Id == connId &&
            c.Name == connName &&
            c.ServiceType == "rest" &&
            c.AuthMode == "static");

        // 3. Strictly zero secrets anywhere in the exported package JSON
        rawJson.Should().NotContain(secretToken);
        rawJson.Should().NotContain(secretRef);
        rawJson.Should().NotContain("HEADER_SECRET_999");
        rawJson.Should().NotContain("encryptedCredentials", because: "connection secrets must never be serialized in portable packages");
    }

    [Fact]
    public async Task ImportPackage_DryRunDetectsMissingConnections_AndApplyCreatesImmutableDraftsAtomically()
    {
        var client = await CreateAuthenticatedClientAsync();
        string suffix = Guid.NewGuid().ToString("N")[..8];
        string connId = $"conn-imp-{suffix}";
        string connName = $"CRM_CONN_{suffix}";
        string soId = $"so-imp-{suffix}";
        string soName = $"Customer_{suffix}";
        string formId = $"form-imp-{suffix}";
        string workflowKey = $"wf-pkg-import-{suffix}";

        string originalPublishedFormFields = "[{\"id\":\"f1\",\"name\":\"customerName\",\"label\":\"Customer\",\"type\":\"text\"}]";

        // 1. Create source artifacts & export manifest
        using (var scope = _factory.Services.CreateScope())
        {
            var connRepo = scope.ServiceProvider.GetRequiredService<IConnectionRepository>();
            var soRepo = scope.ServiceProvider.GetRequiredService<ISmartObjectRepository>();
            var formRepo = scope.ServiceProvider.GetRequiredService<ISmartFormRepository>();
            var defRepo = scope.ServiceProvider.GetRequiredService<IWorkflowDefinitionRepository>();
            var uow = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();

            connRepo.Add(new Connection(
                id: connId,
                name: connName,
                baseUrl: "https://crm.example.com",
                authType: "bearer",
                secretRef: null,
                allowedHostsJson: "[\"crm.example.com\"]",
                defaultHeadersJson: null,
                createdBy: "adel.sebti@corp.internal",
                serviceType: "rest",
                authMode: "static"));

            await soRepo.AddAsync(new SmartObjectEntity(
                id: soId,
                name: soName,
                displayName: $"Customer {suffix}",
                description: "Customer entity",
                category: "Core",
                fieldsJson: "[{\"name\":\"id\",\"type\":\"String\",\"isPrimaryKey\":true}]",
                recordsCount: 0,
                version: 1,
                status: SmartObjectStatus.Published,
                methodsJson: "[]",
                publishedBy: "adel.sebti@corp.internal",
                sourceConnectionId: connId));

            await formRepo.AddAsync(new SmartFormEntity(
                id: formId,
                name: $"CustomerForm_{suffix}",
                title: "Customer Intake",
                description: "Published v1",
                category: "Core",
                fieldsJson: originalPublishedFormFields,
                linkedSmartObjectId: soId,
                linkedWorkflowKey: workflowKey,
                status: "Published",
                publishImmediately: true,
                publishedBy: "adel.sebti@corp.internal"));

            string graphJson = $$"""
            {
              "id": "{{workflowKey}}",
              "name": "Customer Onboarding",
              "version": "1.0",
              "nodes": [
                { "id": "start-1", "type": "trigger", "position": { "x": 0, "y": 0 }, "data": { "nodeType": "trigger", "label": "Start", "triggerData": { "formId": "{{formId}}" } } },
                { "id": "http-1", "type": "http", "position": { "x": 200, "y": 0 }, "data": { "nodeType": "http", "label": "Sync CRM", "httpData": { "connectionRef": "{{connId}}", "method": "POST", "path": "/sync" } } }
              ],
              "edges": []
            }
            """;

            var def = new WorkflowDefinition(workflowKey, "Customer Onboarding", "adel.sebti@corp.internal");
            def.AddVersion(graphJson, "adel.sebti@corp.internal", "Published v1", setActive: true);
            defRepo.Add(def);
            await uow.SaveChangesAsync();
        }

        var exportRes = await client.PostAsJsonAsync("/api/packages/export", new ExportPackageRequest(workflowKey));
        exportRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var manifest = await exportRes.Content.ReadFromJsonAsync<EnvironmentPackageManifest>();
        manifest.Should().NotBeNull();

        // 2. Tampered SHA-256 must be rejected with 400 Bad Request
        var tampered = manifest! with { Sha256 = new string('0', 64) };
        var tamperedRes = await client.PostAsJsonAsync("/api/packages/import", new ImportPackageRequest(tampered, DryRun: true));
        tamperedRes.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        // 3. Remove the connection to simulate a target environment missing that connection
        using (var scope = _factory.Services.CreateScope())
        {
            var connRepo = scope.ServiceProvider.GetRequiredService<IConnectionRepository>();
            var uow = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
            var existingConn = await connRepo.GetByIdAsync(connId);
            existingConn.Should().NotBeNull();
            connRepo.Remove(existingConn!);
            await uow.SaveChangesAsync();
        }

        // 4. Dry-Run must detect missing connection and report updates without modifying DB
        var dryRunRes = await client.PostAsJsonAsync("/api/packages/import", new ImportPackageRequest(manifest, DryRun: true));
        dryRunRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var dryRunReport = await dryRunRes.Content.ReadFromJsonAsync<PackageImportReport>();
        dryRunReport.Should().NotBeNull();
        dryRunReport!.DryRun.Should().BeTrue();
        dryRunReport.Applied.Should().BeFalse();
        dryRunReport.WorkflowsToUpdate.Should().Contain(workflowKey);
        dryRunReport.FormsToUpdate.Should().Contain(formId);
        dryRunReport.SmartObjectsToUpdate.Should().Contain($"{soName}@2");
        dryRunReport.MissingConnections.Should().ContainSingle(c => c.Id == connId && c.Name == connName);

        // 5. Apply import (DryRun: false) atomically
        var applyRes = await client.PostAsJsonAsync("/api/packages/import", new ImportPackageRequest(manifest, DryRun: false));
        applyRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var applyReport = await applyRes.Content.ReadFromJsonAsync<PackageImportReport>();
        applyReport.Should().NotBeNull();
        applyReport!.Applied.Should().BeTrue();
        applyReport.ImportedWorkflowVersionNumber.Should().Be(2);
        applyReport.CreatedConnectionPlaceholders.Should().Contain(connId);

        // 6. Verify immutable drafts & placeholder connection & SecurityAuditEventType.PackageImported
        using (var scope = _factory.Services.CreateScope())
        {
            var connRepo = scope.ServiceProvider.GetRequiredService<IConnectionRepository>();
            var defRepo = scope.ServiceProvider.GetRequiredService<IWorkflowDefinitionRepository>();
            var formRepo = scope.ServiceProvider.GetRequiredService<ISmartFormRepository>();
            var soRepo = scope.ServiceProvider.GetRequiredService<ISmartObjectRepository>();
            var auditService = scope.ServiceProvider.GetRequiredService<IAuditService>();

            var placeholder = await connRepo.GetByIdAsync(connId);
            placeholder.Should().NotBeNull();
            placeholder!.HealthStatus.Should().Be("Unknown");
            placeholder.EncryptedCredentialsJson.Should().BeNull();

            var def = await defRepo.GetByKeyWithVersionsAsync(workflowKey);
            def.Should().NotBeNull();
            def!.Versions.Should().HaveCount(2);
            def.Versions.Single(v => v.VersionNumber == 1).IsActive.Should().BeTrue("existing published version must remain active");
            def.Versions.Single(v => v.VersionNumber == 2).IsActive.Should().BeFalse("imported package version must be created as Draft/inactive");

            var form = await formRepo.GetByIdAsync(formId);
            form.Should().NotBeNull();
            form!.Versions.Should().Contain(v => v.VersionNumber == 1 && v.Status == SmartFormVersionStatus.Published && v.FieldsJson == originalPublishedFormFields);
            form.Versions.Should().Contain(v => v.VersionNumber == 2 && v.Status == SmartFormVersionStatus.Draft);

            var soV1 = await soRepo.GetByNameAndVersionAsync(soName, 1);
            var soV2 = await soRepo.GetByNameAndVersionAsync(soName, 2);
            soV1.Should().NotBeNull();
            soV1!.Status.Should().Be(SmartObjectStatus.Published);
            soV2.Should().NotBeNull();
            soV2!.Status.Should().Be(SmartObjectStatus.Draft);

            var audits = await auditService.GetRecentAsync(20, SecurityAuditEventType.PackageImported);
            audits.Should().Contain(a => a.TargetId == workflowKey);
        }
    }

    [Fact]
    public async Task Login_WhenMfaEnforced_RequiresValidTotpCodeBeforeIssuingFullJwt()
    {
        string suffix = Guid.NewGuid().ToString("N")[..8];
        string userEmail = $"mfa.user.{suffix}@corp.internal";
        const string userPassword = "MfaPassword123!";

        // 1. Seed a dedicated test user
        using (var scope = _factory.Services.CreateScope())
        {
            var userRepo = scope.ServiceProvider.GetRequiredService<ISystemUserRepository>();
            var user = new SystemUser($"usr-mfa-{suffix}", "MFA Test User", userEmail, "Designer", "Security");
            user.SetPassword(userPassword);
            await userRepo.AddAsync(user);
        }

        // 2. Enable global MfaEnforced in SystemSettings (always restored in finally)
        using (var scope = _factory.Services.CreateScope())
        {
            var settingRepo = scope.ServiceProvider.GetRequiredService<ISystemSettingRepository>();
            await settingRepo.SetAsync("security.mfa_enforced", "true", "Security");
            await settingRepo.SaveChangesAsync();
        }

        try
        {
            var client = _factory.CreateClient();

            // 3. Login must NOT issue a full JWT; must return requiresMfa = true + ephemeral mfaChallengeToken
            var loginRes = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(userEmail, userPassword));
            loginRes.StatusCode.Should().Be(HttpStatusCode.OK);
            var loginBody = await loginRes.Content.ReadFromJsonAsync<LoginResponse>();
            loginBody.Should().NotBeNull();
            loginBody!.RequiresMfa.Should().BeTrue();
            loginBody.MfaChallengeToken.Should().NotBeNullOrWhiteSpace();
            loginBody.Token.Should().BeNullOrEmpty("full JWT must not be issued before TOTP verification");

            // 4. Ephemeral challenge token must be rejected as a Bearer token on protected endpoints
            var probeClient = _factory.CreateClient();
            probeClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", loginBody.MfaChallengeToken);
            var meBlocked = await probeClient.GetAsync("/api/auth/me");
            meBlocked.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

            // 5. Provision TOTP secret via /api/auth/mfa/setup using the challenge token
            var setupRes = await client.PostAsJsonAsync("/api/auth/mfa/setup", new MfaSetupRequest(loginBody.MfaChallengeToken));
            setupRes.StatusCode.Should().Be(HttpStatusCode.OK);
            var setupBody = await setupRes.Content.ReadFromJsonAsync<MfaSetupResponse>();
            setupBody.Should().NotBeNull();
            setupBody!.Secret.Should().NotBeNullOrWhiteSpace();
            setupBody.OtpAuthUri.Should().StartWith("otpauth://totp/");
            setupBody.OtpAuthUri.Should().Contain(setupBody.Secret);

            // 6. Confirm TOTP with a valid 6-digit RFC 6238 code
            string validCode = TotpGenerator.ComputeCode(setupBody.Secret);
            var confirmRes = await client.PostAsJsonAsync("/api/auth/mfa/confirm", new MfaConfirmRequest(validCode, loginBody.MfaChallengeToken));
            confirmRes.StatusCode.Should().Be(HttpStatusCode.OK);

            // 7. Invalid TOTP code on /api/auth/mfa/verify must fail with 401 Unauthorized
            string wrongCode = validCode == "000000" ? "111111" : "000000";
            var invalidVerifyRes = await client.PostAsJsonAsync("/api/auth/mfa/verify", new MfaVerifyRequest(loginBody.MfaChallengeToken!, wrongCode));
            invalidVerifyRes.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

            // 8. Valid TOTP code on /api/auth/mfa/verify issues the final full JWT
            var validVerifyRes = await client.PostAsJsonAsync("/api/auth/mfa/verify", new MfaVerifyRequest(loginBody.MfaChallengeToken!, validCode));
            validVerifyRes.StatusCode.Should().Be(HttpStatusCode.OK);
            var finalAuth = await validVerifyRes.Content.ReadFromJsonAsync<LoginResponse>();
            finalAuth.Should().NotBeNull();
            finalAuth!.Token.Should().NotBeNullOrWhiteSpace();
            finalAuth.RequiresMfa.Should().BeFalse();

            // 9. Final JWT works on protected /api/auth/me and reports isMfaEnabled = true
            var authedClient = _factory.CreateClient();
            authedClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", finalAuth.Token);
            var meRes = await authedClient.GetAsync("/api/auth/me");
            meRes.StatusCode.Should().Be(HttpStatusCode.OK);
            var meJson = await meRes.Content.ReadAsStringAsync();
            meJson.Should().Contain("\"isMfaEnabled\":true");
        }
        finally
        {
            using var scope = _factory.Services.CreateScope();
            var settingRepo = scope.ServiceProvider.GetRequiredService<ISystemSettingRepository>();
            await settingRepo.SetAsync("security.mfa_enforced", "false", "Security");
            await settingRepo.SaveChangesAsync();
        }
    }
}
