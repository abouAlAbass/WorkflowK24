using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Configuration;
using WorkflowEngine.Api.Auth;
using WorkflowEngine.Application.Common.Interfaces;
using WorkflowEngine.Domain.Entities;
using WorkflowEngine.Domain.Repositories;
using WorkflowEngine.Domain.Security;

namespace WorkflowEngine.Api.Endpoints;

public record LoginRequest(string Email, string Password);
public record LoginResponse(
    string Token,
    string UserId,
    string Name,
    string Email,
    string Role,
    string Group,
    bool RequiresMfa = false,
    string? MfaChallengeToken = null,
    bool MfaSetupRequired = false);
public record ChangePasswordRequest(string CurrentPassword, string NewPassword);
public record MfaSetupRequest(string? MfaChallengeToken = null);
public record MfaSetupResponse(string Secret, string OtpAuthUri, string Issuer, string AccountEmail);
public record MfaConfirmRequest(string Code, string? MfaChallengeToken = null);
public record MfaVerifyRequest(string MfaChallengeToken, string Code);

public static class AuthEndpoints
{
    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth")
            .WithTags("Authentication");

        group.MapPost("/login", async (
            LoginRequest request,
            ISystemUserRepository userRepository,
            ISystemSettingRepository settingRepository,
            IUserAuditRepository audit,
            IJwtTokenService tokenService,
            IConfiguration configuration,
            CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
            {
                return Results.BadRequest(new { error = "Email and password are required." });
            }

            int maxAttempts = int.TryParse(configuration["Auth:MaxFailedAttempts"], out var m) && m > 0 ? m : 5;
            int lockoutMinutes = int.TryParse(configuration["Auth:LockoutMinutes"], out var l) && l > 0 ? l : 15;
            var now = DateTime.UtcNow;

            string email = request.Email.Trim().ToLowerInvariant();
            var user = await userRepository.GetByEmailAsync(email, ct);

            if (user != null && user.IsLockedOut(now))
            {
                return Results.Json(
                    new { error = "Account temporarily locked after too many failed attempts.", lockedUntil = user.LockoutEnd },
                    statusCode: StatusCodes.Status423Locked);
            }

            if (user == null || !user.VerifyPassword(request.Password))
            {
                if (user != null)
                {
                    bool nowLocked = user.RegisterFailedLogin(maxAttempts, TimeSpan.FromMinutes(lockoutMinutes), now);
                    await userRepository.UpdateAsync(user, ct);
                    if (nowLocked)
                    {
                        await audit.AddAsync(new UserAuditLog(
                            user.Id, user.Email, UserAuditActions.AccountLocked, user.Id, user.Email,
                            $"Locked for {lockoutMinutes} min after {maxAttempts} failed attempts"), ct);
                    }
                }

                return Results.Unauthorized();
            }

            if (user.FailedLoginCount > 0 || user.LockoutEnd.HasValue)
            {
                user.ResetLockout();
                await userRepository.UpdateAsync(user, ct);
            }

            if (!string.Equals(user.Status, "Active", StringComparison.OrdinalIgnoreCase))
            {
                return Results.Json(new { error = "User account is inactive." }, statusCode: StatusCodes.Status403Forbidden);
            }

            var mfaSetting = await settingRepository.GetByKeyAsync("security.mfa_enforced", ct);
            bool mfaEnforced = mfaSetting != null && bool.TryParse(mfaSetting.Value, out var enforced) && enforced;

            if (mfaEnforced || user.IsMfaEnabled)
            {
                string challengeToken = tokenService.GenerateMfaChallengeToken(user.Id, user.Email);
                return Results.Ok(new LoginResponse(
                    Token: string.Empty,
                    UserId: user.Id,
                    Name: user.Name,
                    Email: user.Email,
                    Role: user.Role,
                    Group: user.Group,
                    RequiresMfa: true,
                    MfaChallengeToken: challengeToken,
                    MfaSetupRequired: !user.IsMfaEnabled));
            }

            var token = tokenService.GenerateToken(user.Id, user.Email, user.Role, user.Group);

            return Results.Ok(new LoginResponse(token, user.Id, user.Name, user.Email, user.Role, user.Group));
        })
        .AllowAnonymous()
        .RequireRateLimiting("AuthPolicy")
        .WithName("Login")
        .WithSummary("Authenticates a user against PBKDF2 credentials and returns a JWT Bearer token or an MFA challenge.");

        group.MapPost("/mfa/setup", async (
            HttpContext httpContext,
            ISystemUserRepository userRepository,
            ISecretProtector secretProtector,
            IJwtTokenService tokenService,
            CancellationToken ct) =>
        {
            MfaSetupRequest? request = null;
            if (httpContext.Request.ContentLength is > 0)
            {
                try
                {
                    request = await httpContext.Request.ReadFromJsonAsync<MfaSetupRequest>(ct);
                }
                catch
                {
                    // Empty or non-JSON body is acceptable when authenticated with Bearer JWT.
                }
            }

            var user = await ResolveMfaActorAsync(httpContext.User, request?.MfaChallengeToken, userRepository, tokenService, ct);
            if (user == null)
            {
                return Results.Unauthorized();
            }

            string base32Secret = TotpGenerator.GenerateBase32Secret();
            string encryptedSecret = secretProtector.Protect(base32Secret, SecretPurposes.UserMfa);

            user.SetPendingTotpSecret(encryptedSecret);
            await userRepository.UpdateAsync(user, ct);

            const string issuer = "Tamam";
            string otpAuthUri = TotpGenerator.BuildOtpAuthUri(user.Email, base32Secret, issuer);

            return Results.Ok(new MfaSetupResponse(base32Secret, otpAuthUri, issuer, user.Email));
        })
        .AllowAnonymous()
        .RequireRateLimiting("AuthPolicy")
        .WithName("SetupMfaTotp")
        .WithSummary("Provisions a new Base32 TOTP secret and otpauth:// URI for the authenticated or challenged user.");

        group.MapPost("/mfa/confirm", async (
            MfaConfirmRequest request,
            HttpContext httpContext,
            ISystemUserRepository userRepository,
            ISecretProtector secretProtector,
            IJwtTokenService tokenService,
            IAuditService securityAudit,
            CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(request.Code))
            {
                return Results.BadRequest(new { error = "A 6-digit TOTP verification code is required." });
            }

            var user = await ResolveMfaActorAsync(httpContext.User, request.MfaChallengeToken, userRepository, tokenService, ct);
            if (user == null)
            {
                return Results.Unauthorized();
            }

            if (string.IsNullOrWhiteSpace(user.EncryptedTotpSecret))
            {
                return Results.BadRequest(new { error = "MFA setup has not been initiated for this user." });
            }

            string base32Secret;
            try
            {
                base32Secret = secretProtector.Unprotect(user.EncryptedTotpSecret, SecretPurposes.UserMfa);
            }
            catch
            {
                return Results.BadRequest(new { error = "Stored MFA secret could not be decrypted. Please re-run MFA setup." });
            }

            if (!TotpGenerator.VerifyCode(base32Secret, request.Code))
            {
                return Results.BadRequest(new { error = "Invalid 6-digit TOTP code." });
            }

            user.EnableMfa();
            await userRepository.UpdateAsync(user, ct);

            await securityAudit.RecordAsync(
                SecurityAuditEventType.MfaEnabled,
                user.Id,
                "SystemUser",
                user.Id,
                new Dictionary<string, object?> { ["email"] = user.Email },
                ct);

            return Results.Ok(new { mfaEnabled = true, message = "MFA TOTP enabled successfully." });
        })
        .AllowAnonymous()
        .RequireRateLimiting("AuthPolicy")
        .WithName("ConfirmMfaTotp")
        .WithSummary("Verifies the initial 6-digit TOTP code and activates MFA on the user account.");

        group.MapPost("/mfa/verify", async (
            MfaVerifyRequest request,
            ISystemUserRepository userRepository,
            ISecretProtector secretProtector,
            IJwtTokenService tokenService,
            IAuditService securityAudit,
            CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(request.MfaChallengeToken) || string.IsNullOrWhiteSpace(request.Code))
            {
                return Results.BadRequest(new { error = "mfaChallengeToken and a 6-digit code are required." });
            }

            var challenge = tokenService.ValidateMfaChallengeToken(request.MfaChallengeToken);
            if (challenge == null)
            {
                return Results.Unauthorized();
            }

            var user = await userRepository.GetByIdAsync(challenge.UserId, ct);
            if (user == null || !string.Equals(user.Status, "Active", StringComparison.OrdinalIgnoreCase))
            {
                return Results.Unauthorized();
            }

            if (string.IsNullOrWhiteSpace(user.EncryptedTotpSecret))
            {
                return Results.BadRequest(new { error = "MFA is not configured for this account. Complete MFA setup first." });
            }

            string base32Secret;
            try
            {
                base32Secret = secretProtector.Unprotect(user.EncryptedTotpSecret, SecretPurposes.UserMfa);
            }
            catch
            {
                return Results.Unauthorized();
            }

            if (!TotpGenerator.VerifyCode(base32Secret, request.Code))
            {
                return Results.Json(new { error = "Invalid MFA verification code." }, statusCode: StatusCodes.Status401Unauthorized);
            }

            if (!user.IsMfaEnabled)
            {
                user.EnableMfa();
                await userRepository.UpdateAsync(user, ct);
            }

            await securityAudit.RecordAsync(
                SecurityAuditEventType.MfaVerified,
                user.Id,
                "SystemUser",
                user.Id,
                new Dictionary<string, object?> { ["email"] = user.Email },
                ct);

            var token = tokenService.GenerateToken(user.Id, user.Email, user.Role, user.Group);
            return Results.Ok(new LoginResponse(token, user.Id, user.Name, user.Email, user.Role, user.Group));
        })
        .AllowAnonymous()
        .RequireRateLimiting("AuthPolicy")
        .WithName("VerifyMfaTotp")
        .WithSummary("Verifies a 6-digit RFC 6238 TOTP code against an ephemeral MFA challenge token and issues the final JWT.");

        group.MapPost("/change-password", async (
            ChangePasswordRequest request,
            ClaimsPrincipal principal,
            ISystemUserRepository userRepository,
            IUserAuditRepository audit,
            CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(request.CurrentPassword) ||
                string.IsNullOrWhiteSpace(request.NewPassword))
            {
                return Results.BadRequest(new { error = "Current password and a new password are required." });
            }

            if (!PasswordPolicy.IsValid(request.NewPassword))
            {
                return Results.BadRequest(new { error = PasswordPolicy.Description });
            }

            var email = principal.FindFirstValue(ClaimTypes.Email)
                ?? principal.FindFirstValue(JwtRegisteredClaimNames.Email);

            if (string.IsNullOrWhiteSpace(email))
            {
                return Results.Unauthorized();
            }

            var user = await userRepository.GetByEmailAsync(email, ct);
            if (user == null || !user.VerifyPassword(request.CurrentPassword))
            {
                return Results.BadRequest(new { error = "Current password is incorrect." });
            }

            user.SetPassword(request.NewPassword);
            await userRepository.UpdateAsync(user, ct);
            await audit.AddAsync(new UserAuditLog(user.Id, user.Email, UserAuditActions.PasswordChanged, user.Id, user.Email), ct);

            return Results.Ok(new { message = "Password updated successfully." });
        })
        .RequireAuthorization()
        .WithName("ChangePassword")
        .WithSummary("Updates the authenticated user's PBKDF2 password hash.");

        group.MapGet("/me", async (
            ClaimsPrincipal principal,
            ISystemUserRepository userRepository,
            CancellationToken ct) =>
        {
            var email = principal.FindFirstValue(ClaimTypes.Email)
                ?? principal.FindFirstValue(JwtRegisteredClaimNames.Email);

            if (string.IsNullOrWhiteSpace(email))
            {
                return Results.Unauthorized();
            }

            var user = await userRepository.GetByEmailAsync(email, ct);
            if (user == null)
            {
                return Results.NotFound();
            }

            return Results.Ok(new
            {
                userId = user.Id,
                name = user.Name,
                email = user.Email,
                role = user.Role,
                group = user.Group,
                status = user.Status,
                avatarUrl = user.AvatarUrl,
                isMfaEnabled = user.IsMfaEnabled
            });
        })
        .RequireAuthorization()
        .WithName("GetCurrentUser")
        .WithSummary("Returns the currently authenticated user's profile.");

        return app;
    }

    private static async Task<SystemUser?> ResolveMfaActorAsync(
        ClaimsPrincipal principal,
        string? challengeToken,
        ISystemUserRepository userRepository,
        IJwtTokenService tokenService,
        CancellationToken ct)
    {
        if (principal.Identity?.IsAuthenticated == true)
        {
            var email = principal.FindFirstValue(ClaimTypes.Email)
                ?? principal.FindFirstValue(JwtRegisteredClaimNames.Email);
            if (!string.IsNullOrWhiteSpace(email))
            {
                var user = await userRepository.GetByEmailAsync(email, ct);
                if (user != null && string.Equals(user.Status, "Active", StringComparison.OrdinalIgnoreCase))
                {
                    return user;
                }
            }
        }

        if (!string.IsNullOrWhiteSpace(challengeToken))
        {
            var payload = tokenService.ValidateMfaChallengeToken(challengeToken);
            if (payload != null)
            {
                var user = await userRepository.GetByIdAsync(payload.UserId, ct);
                if (user != null && string.Equals(user.Status, "Active", StringComparison.OrdinalIgnoreCase))
                {
                    return user;
                }
            }
        }

        return null;
    }
}
