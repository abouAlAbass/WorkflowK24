using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using WorkflowEngine.Application.Common.Interfaces;
using WorkflowEngine.Application.Services;
using WorkflowEngine.Domain.Entities;
using WorkflowEngine.Domain.Repositories;

namespace WorkflowEngine.Api.Endpoints;

public record WebhookTriggerResult(
    string InstanceId,
    string WorkflowKey,
    string Status,
    string? DeliveryId,
    bool Replayed
);

public static class WebhookEndpoints
{
    private const string SignatureHeaderName = "X-Tamam-Signature";
    private const string DeliveryIdHeaderName = "X-Tamam-Delivery-Id";
    private const string SignaturePrefix = "sha256=";

    public static IEndpointRouteBuilder MapWebhookEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/webhooks/{workflowKey}", async (
            string workflowKey,
            HttpContext httpContext,
            IWorkflowDefinitionRepository definitionRepository,
            ICommandLogRepository commandLogRepository,
            IWorkflowInstanceStarter instanceStarter,
            ISecretProtector secretProtector,
            IUnitOfWork unitOfWork,
            CancellationToken ct) =>
        {
            var definition = await definitionRepository.GetByKeyWithVersionsAsync(workflowKey, ct);
            if (definition == null || !definition.Versions.Any(v => v.IsActive))
            {
                return Results.NotFound(new { code = "WORKFLOW_NOT_FOUND", message = $"Published workflow '{workflowKey}' not found." });
            }

            if (string.IsNullOrWhiteSpace(definition.WebhookSecretEncrypted))
            {
                return Results.Unauthorized();
            }

            // Read exact raw request body bytes for HMAC-SHA256 verification
            byte[] rawBodyBytes;
            using (var ms = new MemoryStream())
            {
                await httpContext.Request.Body.CopyToAsync(ms, ct);
                rawBodyBytes = ms.ToArray();
            }

            string? providedSignature = httpContext.Request.Headers[SignatureHeaderName].FirstOrDefault();
            if (!TryVerifyHmacSignature(providedSignature, rawBodyBytes, definition.WebhookSecretEncrypted, secretProtector))
            {
                return Results.Unauthorized();
            }

            // Parse JSON payload
            object webhookPayload;
            if (rawBodyBytes.Length == 0)
            {
                webhookPayload = new Dictionary<string, object>();
            }
            else
            {
                try
                {
                    using var doc = JsonDocument.Parse(rawBodyBytes);
                    webhookPayload = doc.RootElement.Clone();
                }
                catch (JsonException)
                {
                    return Results.BadRequest(new { code = "INVALID_JSON", message = "Webhook payload must be valid JSON." });
                }
            }

            // Anti-replay & idempotency via X-Tamam-Delivery-Id in CommandLog
            string? deliveryId = httpContext.Request.Headers[DeliveryIdHeaderName].FirstOrDefault()?.Trim();
            Guid commandId = !string.IsNullOrWhiteSpace(deliveryId)
                ? DeriveDeliveryCommandId(workflowKey, deliveryId)
                : Guid.NewGuid();

            if (!string.IsNullOrWhiteSpace(deliveryId))
            {
                var existing = await commandLogRepository.GetByIdAsync(commandId, ct);
                if (existing != null)
                {
                    var replayResult = JsonSerializer.Deserialize<WebhookTriggerResult>(existing.ResultJson);
                    if (replayResult != null)
                    {
                        return Results.Ok(replayResult with { Replayed = true });
                    }

                    return Results.Ok(new WebhookTriggerResult(existing.InstanceId, workflowKey, "Replayed", deliveryId, Replayed: true));
                }
            }

            var (result, wasReplayed) = await unitOfWork.ExecuteInTransactionAsync(async txCt =>
            {
                if (!string.IsNullOrWhiteSpace(deliveryId))
                {
                    var existingInTx = await commandLogRepository.GetByIdAsync(commandId, txCt);
                    if (existingInTx != null)
                    {
                        var replayResult = JsonSerializer.Deserialize<WebhookTriggerResult>(existingInTx.ResultJson)
                            ?? new WebhookTriggerResult(existingInTx.InstanceId, workflowKey, "Replayed", deliveryId, Replayed: true);
                        return (replayResult with { Replayed = true }, true);
                    }
                }

                var triggerVariables = new Dictionary<string, object>
                {
                    ["webhookPayload"] = webhookPayload
                };
                if (!string.IsNullOrWhiteSpace(deliveryId))
                {
                    triggerVariables["webhookDeliveryId"] = deliveryId;
                }

                var instance = await instanceStarter.StartAsync(
                    workflowKey,
                    initiatorId: "webhook",
                    triggerVariables: triggerVariables,
                    ct: txCt);

                var createdResult = new WebhookTriggerResult(
                    instance.InstanceId,
                    workflowKey,
                    instance.Status.ToString(),
                    deliveryId,
                    Replayed: false);

                string resultJson = JsonSerializer.Serialize(createdResult);
                commandLogRepository.Add(new CommandLog(commandId, instance.InstanceId, "WebhookTrigger", resultJson));

                await unitOfWork.SaveChangesAsync(txCt);
                return (createdResult, false);
            }, ct);

            return wasReplayed
                ? Results.Ok(result)
                : Results.Accepted($"/api/instances/{result.InstanceId}", result);
        })
        .AllowAnonymous()
        .RequireRateLimiting("AuthPolicy")
        .WithTags("Webhooks")
        .WithName("TriggerWorkflowWebhook")
        .WithSummary("Triggers a published workflow via HMAC-SHA256 authenticated webhook with replay protection.");

        return app;
    }

    private static bool TryVerifyHmacSignature(
        string? signatureHeader,
        byte[] rawBodyBytes,
        string encryptedSecret,
        ISecretProtector secretProtector)
    {
        if (string.IsNullOrWhiteSpace(signatureHeader) ||
            !signatureHeader.StartsWith(SignaturePrefix, StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        string providedHex = signatureHeader[SignaturePrefix.Length..].Trim();
        if (providedHex.Length != 64)
        {
            return false;
        }

        byte[] providedHashBytes;
        try
        {
            providedHashBytes = Convert.FromHexString(providedHex);
        }
        catch (FormatException)
        {
            return false;
        }

        string secretPlaintext;
        try
        {
            secretPlaintext = secretProtector.Unprotect(encryptedSecret, SecretPurposes.Webhooks);
        }
        catch
        {
            return false;
        }

        byte[] keyBytes = Encoding.UTF8.GetBytes(secretPlaintext);
        byte[] expectedHashBytes = HMACSHA256.HashData(keyBytes, rawBodyBytes);
        return CryptographicOperations.FixedTimeEquals(expectedHashBytes, providedHashBytes);
    }

    private static Guid DeriveDeliveryCommandId(string workflowKey, string deliveryId)
    {
        byte[] hash = SHA256.HashData(Encoding.UTF8.GetBytes($"webhook:{workflowKey}:{deliveryId}"));
        Span<byte> guidBytes = stackalloc byte[16];
        hash.AsSpan(0, 16).CopyTo(guidBytes);
        return new Guid(guidBytes);
    }
}
