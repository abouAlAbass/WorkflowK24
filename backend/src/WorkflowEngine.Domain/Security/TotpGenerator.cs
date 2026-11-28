using System.Security.Cryptography;
using System.Text;

namespace WorkflowEngine.Domain.Security;

/// <summary>
/// Pure RFC 6238 / RFC 4226 TOTP (Time-Based One-Time Password) implementation using HMAC-SHA1,
/// 6-digit codes, and 30-second time steps with RFC 4648 Base32 secret encoding.
/// </summary>
public static class TotpGenerator
{
    public const int DefaultDigits = 6;
    public const int DefaultPeriodSeconds = 30;
    public const int DefaultSecretByteLength = 20;

    private const string Base32Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

    /// <summary>
    /// Generates a cryptographically random 160-bit secret encoded in unpadded RFC 4648 Base32.
    /// </summary>
    public static string GenerateBase32Secret(int byteLength = DefaultSecretByteLength)
    {
        if (byteLength < 10)
        {
            throw new ArgumentOutOfRangeException(nameof(byteLength), "TOTP secret must be at least 10 bytes (80 bits).");
        }

        byte[] bytes = RandomNumberGenerator.GetBytes(byteLength);
        return EncodeBase32(bytes);
    }

    /// <summary>
    /// Builds a standard <c>otpauth://totp/...</c> provisioning URI compatible with Google Authenticator,
    /// Microsoft Authenticator, 1Password, and Authy.
    /// </summary>
    public static string BuildOtpAuthUri(string accountEmail, string base32Secret, string issuer = "Tamam")
    {
        if (string.IsNullOrWhiteSpace(accountEmail))
            throw new ArgumentException("Account email is required.", nameof(accountEmail));
        if (string.IsNullOrWhiteSpace(base32Secret))
            throw new ArgumentException("Base32 secret is required.", nameof(base32Secret));

        string safeIssuer = Uri.EscapeDataString(string.IsNullOrWhiteSpace(issuer) ? "Tamam" : issuer.Trim());
        string safeAccount = Uri.EscapeDataString(accountEmail.Trim());
        string normalizedSecret = base32Secret.Trim().Replace(" ", string.Empty).Replace("-", string.Empty).ToUpperInvariant();

        return $"otpauth://totp/{safeIssuer}:{safeAccount}?secret={normalizedSecret}&issuer={safeIssuer}&algorithm=SHA1&digits={DefaultDigits}&period={DefaultPeriodSeconds}";
    }

    /// <summary>
    /// Computes the 6-digit TOTP code for the given Base32 secret and UTC timestamp.
    /// </summary>
    public static string ComputeCode(string base32Secret, DateTimeOffset? utcNow = null)
    {
        byte[] key = DecodeBase32(base32Secret);
        long unixSeconds = (utcNow ?? DateTimeOffset.UtcNow).ToUnixTimeSeconds();
        long counter = unixSeconds / DefaultPeriodSeconds;
        return ComputeHotp(key, counter, DefaultDigits);
    }

    /// <summary>
    /// Validates a 6-digit TOTP code against the current time step and an optional +/- <paramref name="allowedDriftSteps"/>
    /// clock-skew window (default: +/- 1 step = +/- 30 seconds) using constant-time comparison.
    /// </summary>
    public static bool VerifyCode(string base32Secret, string? code, DateTimeOffset? utcNow = null, int allowedDriftSteps = 1)
    {
        if (string.IsNullOrWhiteSpace(base32Secret) || string.IsNullOrWhiteSpace(code))
        {
            return false;
        }

        string normalizedCode = code.Trim().Replace(" ", string.Empty).Replace("-", string.Empty);
        if (normalizedCode.Length != DefaultDigits || !normalizedCode.All(char.IsDigit))
        {
            return false;
        }

        byte[] key;
        try
        {
            key = DecodeBase32(base32Secret);
        }
        catch
        {
            return false;
        }

        long unixSeconds = (utcNow ?? DateTimeOffset.UtcNow).ToUnixTimeSeconds();
        long currentStep = unixSeconds / DefaultPeriodSeconds;
        byte[] suppliedBytes = Encoding.ASCII.GetBytes(normalizedCode);

        bool matched = false;
        for (int stepOffset = -allowedDriftSteps; stepOffset <= allowedDriftSteps; stepOffset++)
        {
            long candidateStep = currentStep + stepOffset;
            if (candidateStep < 0) continue;

            string expected = ComputeHotp(key, candidateStep, DefaultDigits);
            byte[] expectedBytes = Encoding.ASCII.GetBytes(expected);
            if (CryptographicOperations.FixedTimeEquals(suppliedBytes, expectedBytes))
            {
                matched = true;
            }
        }

        return matched;
    }

    private static string ComputeHotp(byte[] key, long counter, int digits)
    {
        byte[] counterBytes = BitConverter.GetBytes(counter);
        if (BitConverter.IsLittleEndian)
        {
            Array.Reverse(counterBytes);
        }

        byte[] hash = HMACSHA1.HashData(key, counterBytes);
        int offset = hash[^1] & 0x0F;
        int binaryCode =
            ((hash[offset] & 0x7F) << 24) |
            ((hash[offset + 1] & 0xFF) << 16) |
            ((hash[offset + 2] & 0xFF) << 8) |
            (hash[offset + 3] & 0xFF);

        int modulo = (int)Math.Pow(10, digits);
        int otp = binaryCode % modulo;
        return otp.ToString($"D{digits}");
    }

    public static string EncodeBase32(ReadOnlySpan<byte> data)
    {
        if (data.IsEmpty) return string.Empty;

        var result = new StringBuilder((data.Length * 8 + 4) / 5);
        int buffer = data[0];
        int next = 1;
        int bitsLeft = 8;

        while (bitsLeft > 0 || next < data.Length)
        {
            if (bitsLeft < 5)
            {
                if (next < data.Length)
                {
                    buffer <<= 8;
                    buffer |= data[next++] & 0xFF;
                    bitsLeft += 8;
                }
                else
                {
                    int pad = 5 - bitsLeft;
                    buffer <<= pad;
                    bitsLeft += pad;
                }
            }

            int index = (buffer >> (bitsLeft - 5)) & 0x1F;
            bitsLeft -= 5;
            result.Append(Base32Alphabet[index]);
        }

        return result.ToString();
    }

    public static byte[] DecodeBase32(string base32)
    {
        if (string.IsNullOrWhiteSpace(base32))
        {
            throw new ArgumentException("Base32 input is required.", nameof(base32));
        }

        string cleaned = base32.Trim()
            .Replace(" ", string.Empty)
            .Replace("-", string.Empty)
            .TrimEnd('=')
            .ToUpperInvariant();

        if (cleaned.Length == 0)
        {
            throw new ArgumentException("Base32 input contains no data.", nameof(base32));
        }

        var output = new List<byte>(cleaned.Length * 5 / 8);
        int buffer = 0;
        int bitsLeft = 0;

        foreach (char c in cleaned)
        {
            int val = Base32Alphabet.IndexOf(c);
            if (val < 0)
            {
                throw new FormatException($"Invalid Base32 character '{c}'.");
            }

            buffer <<= 5;
            buffer |= val & 0x1F;
            bitsLeft += 5;

            if (bitsLeft >= 8)
            {
                output.Add((byte)((buffer >> (bitsLeft - 8)) & 0xFF));
                bitsLeft -= 8;
            }
        }

        return output.ToArray();
    }
}
