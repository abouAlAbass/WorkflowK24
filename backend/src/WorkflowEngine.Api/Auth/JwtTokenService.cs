using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace WorkflowEngine.Api.Auth;

public record MfaChallengePayload(string UserId, string Email);

public interface IJwtTokenService
{
    string GenerateToken(string userId, string email, string role, string group);
    string GenerateMfaChallengeToken(string userId, string email);
    MfaChallengePayload? ValidateMfaChallengeToken(string challengeToken);
}

public class JwtTokenService : IJwtTokenService
{
    private const string MfaChallengeAudience = "WorkflowEngine.MfaChallenge";
    private const string MfaPurposeClaim = "purpose";
    private const string MfaPurposeValue = "mfa_challenge";
    private readonly IConfiguration _configuration;

    public JwtTokenService(IConfiguration configuration)
    {
        _configuration = configuration ?? throw new ArgumentNullException(nameof(configuration));
    }

    public string GenerateToken(string userId, string email, string role, string group)
    {
        var (key, issuer, audience) = GetJwtSettings();
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, userId),
            new Claim(JwtRegisteredClaimNames.Email, email),
            new Claim(ClaimTypes.Role, role),
            new Claim("group", group),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: DateTime.UtcNow.AddDays(7),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public string GenerateMfaChallengeToken(string userId, string email)
    {
        var (key, issuer, _) = GetJwtSettings();
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, userId),
            new Claim(JwtRegisteredClaimNames.Email, email),
            new Claim(MfaPurposeClaim, MfaPurposeValue),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: MfaChallengeAudience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(5),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public MfaChallengePayload? ValidateMfaChallengeToken(string challengeToken)
    {
        if (string.IsNullOrWhiteSpace(challengeToken))
        {
            return null;
        }

        var (key, issuer, _) = GetJwtSettings();
        var handler = new JwtSecurityTokenHandler();
        var parameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = issuer,
            ValidAudience = MfaChallengeAudience,
            IssuerSigningKey = key,
            ClockSkew = TimeSpan.FromSeconds(30)
        };

        try
        {
            var principal = handler.ValidateToken(challengeToken, parameters, out _);
            var purpose = principal.FindFirst(MfaPurposeClaim)?.Value;
            if (!string.Equals(purpose, MfaPurposeValue, StringComparison.Ordinal))
            {
                return null;
            }

            var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? principal.FindFirstValue(JwtRegisteredClaimNames.Sub);
            var email = principal.FindFirstValue(ClaimTypes.Email)
                ?? principal.FindFirstValue(JwtRegisteredClaimNames.Email);

            if (string.IsNullOrWhiteSpace(userId) || string.IsNullOrWhiteSpace(email))
            {
                return null;
            }

            return new MfaChallengePayload(userId, email);
        }
        catch
        {
            return null;
        }
    }

    private (SymmetricSecurityKey Key, string Issuer, string Audience) GetJwtSettings()
    {
        var secretKey = _configuration["Jwt:SecretKey"];
        if (string.IsNullOrWhiteSpace(secretKey) || Encoding.UTF8.GetByteCount(secretKey) < 32)
        {
            throw new InvalidOperationException(
                "JWT secret key is missing or shorter than 32 bytes. Configure 'Jwt:SecretKey' via environment variables or secret store.");
        }

        var issuer = _configuration["Jwt:Issuer"] ?? "WorkflowEngine.Api";
        var audience = _configuration["Jwt:Audience"] ?? "WorkflowEngine.Frontend";
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        return (key, issuer, audience);
    }
}
