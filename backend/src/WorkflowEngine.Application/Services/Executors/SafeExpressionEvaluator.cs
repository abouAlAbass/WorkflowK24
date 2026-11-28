using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using WorkflowEngine.Domain.Entities;

namespace WorkflowEngine.Application.Services.Executors;

/// <summary>
/// Deterministic, eval-free expression parser and evaluator for SetVariable nodes.
/// Supports:
/// - Variable placeholders: {{vars.x}}, {{vars.nested.prop}}, {{x}}, {{instanceId}}, {{workflowKey}}, {{initiatorId}}
/// - Literals: numbers, single/double quoted strings, true, false, null
/// - Arithmetic operators: +, -, *, / with standard precedence and parentheses
/// - String concatenation via + (when either operand is a string)
/// - Date functions: now(), addDays(date, days), addHours(date, hours), addMinutes(date, minutes)
/// - Plain template string fallback (e.g. "INV-{{vars.orderId}}")
/// </summary>
public static class SafeExpressionEvaluator
{
    public static JsonNode? Evaluate(
        string? expression,
        WorkflowInstance instance,
        JsonObject workingVars,
        string executionKey,
        DateTime? utcNowOverride = null)
    {
        if (expression == null)
        {
            return null;
        }

        string trimmed = expression.Trim();
        if (trimmed.Length == 0)
        {
            return JsonValue.Create(string.Empty);
        }

        DateTime utcNow = utcNowOverride ?? DateTime.UtcNow;

        try
        {
            var tokens = Tokenize(trimmed);
            var parser = new Parser(tokens, instance, workingVars, executionKey, utcNow);
            object? value = parser.ParseExpression();
            if (!parser.IsAtEnd)
            {
                throw new ParseFallbackException("Unexpected trailing tokens.");
            }

            return ConvertToJsonNode(value);
        }
        catch (ParseFallbackException)
        {
            // Fallback for unquoted template strings like "Hello {{vars.name}}" or "ORD-{{vars.id}}"
            string resolved = ResolveTemplateString(expression, instance, workingVars, executionKey);
            return JsonValue.Create(resolved);
        }
    }

    private static string ResolveTemplateString(
        string template,
        WorkflowInstance instance,
        JsonObject workingVars,
        string executionKey)
    {
        if (!template.Contains("{{", StringComparison.Ordinal))
        {
            return template;
        }

        var sb = new StringBuilder(template.Length);
        int i = 0;
        while (i < template.Length)
        {
            int start = template.IndexOf("{{", i, StringComparison.Ordinal);
            if (start < 0)
            {
                sb.Append(template, i, template.Length - i);
                break;
            }

            sb.Append(template, i, start - i);
            int end = template.IndexOf("}}", start + 2, StringComparison.Ordinal);
            if (end < 0)
            {
                sb.Append(template, start, template.Length - start);
                break;
            }

            string key = template.Substring(start + 2, end - (start + 2)).Trim();
            if (TryResolveVariable(key, instance, workingVars, executionKey, out object? resolvedVal))
            {
                sb.Append(FormatValueAsString(resolvedVal));
            }
            else
            {
                sb.Append(template, start, end + 2 - start);
            }

            i = end + 2;
        }

        return sb.ToString();
    }

    private static bool TryResolveVariable(
        string key,
        WorkflowInstance instance,
        JsonObject workingVars,
        string executionKey,
        out object? value)
    {
        if (key.Equals("execution_key", StringComparison.OrdinalIgnoreCase))
        {
            value = executionKey;
            return true;
        }
        if (key.Equals("instanceId", StringComparison.OrdinalIgnoreCase))
        {
            value = instance.InstanceId;
            return true;
        }
        if (key.Equals("workflowKey", StringComparison.OrdinalIgnoreCase))
        {
            value = instance.WorkflowKey;
            return true;
        }
        if (key.Equals("initiatorId", StringComparison.OrdinalIgnoreCase) ||
            key.Equals("requester", StringComparison.OrdinalIgnoreCase))
        {
            value = instance.InitiatorId;
            return true;
        }

        string path = key.StartsWith("vars.", StringComparison.OrdinalIgnoreCase)
            ? key[5..]
            : key;

        if (TryResolveJsonNodePath(workingVars, path, out JsonNode? node))
        {
            value = UnwrapJsonNode(node);
            return true;
        }

        value = null;
        return false;
    }

    private static bool TryResolveJsonNodePath(JsonNode? root, string path, out JsonNode? result)
    {
        result = null;
        if (root == null || string.IsNullOrWhiteSpace(path))
        {
            return false;
        }

        JsonNode? current = root;
        foreach (string segment in path.Split('.', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            if (current is not JsonObject obj)
            {
                return false;
            }

            if (obj.TryGetPropertyValue(segment, out var exact))
            {
                current = exact;
                continue;
            }

            bool found = false;
            foreach (var kv in obj)
            {
                if (string.Equals(kv.Key, segment, StringComparison.OrdinalIgnoreCase))
                {
                    current = kv.Value;
                    found = true;
                    break;
                }
            }

            if (!found)
            {
                return false;
            }
        }

        result = current;
        return true;
    }

    private static object? UnwrapJsonNode(JsonNode? node)
    {
        if (node == null) return null;
        if (node is JsonValue val)
        {
            if (val.TryGetValue<decimal>(out var dec)) return dec;
            if (val.TryGetValue<double>(out var dbl)) return (decimal)dbl;
            if (val.TryGetValue<long>(out var lng)) return (decimal)lng;
            if (val.TryGetValue<bool>(out var b)) return b;
            if (val.TryGetValue<string>(out var s)) return s;
            if (val.TryGetValue<DateTime>(out var dt)) return dt.ToUniversalTime();
            return val.ToJsonString();
        }

        return node.DeepClone();
    }

    private static JsonNode? ConvertToJsonNode(object? value)
    {
        return value switch
        {
            null => null,
            JsonNode node => node.DeepClone(),
            decimal dec => JsonValue.Create(NormalizeDecimal(dec)),
            double dbl => JsonValue.Create(dbl),
            int i => JsonValue.Create(i),
            long l => JsonValue.Create(l),
            bool b => JsonValue.Create(b),
            DateTime dt => JsonValue.Create(DateTime.SpecifyKind(dt.ToUniversalTime(), DateTimeKind.Utc).ToString("O")),
            string s => JsonValue.Create(s),
            _ => JsonValue.Create(Convert.ToString(value, CultureInfo.InvariantCulture))
        };
    }

    private static decimal NormalizeDecimal(decimal value)
    {
        // Strip trailing fractional zeros (e.g. 12.00 -> 12) for clean JSON output
        return value / 1.000000000000000000000000000000000m;
    }

    private static string FormatValueAsString(object? value)
    {
        return value switch
        {
            null => string.Empty,
            string s => s,
            decimal dec => NormalizeDecimal(dec).ToString(CultureInfo.InvariantCulture),
            double dbl => dbl.ToString(CultureInfo.InvariantCulture),
            bool b => b ? "true" : "false",
            DateTime dt => DateTime.SpecifyKind(dt.ToUniversalTime(), DateTimeKind.Utc).ToString("O"),
            JsonNode node => node.ToJsonString(),
            _ => Convert.ToString(value, CultureInfo.InvariantCulture) ?? string.Empty
        };
    }

    private enum TokenKind
    {
        Number,
        String,
        Placeholder,
        Identifier,
        Plus,
        Minus,
        Star,
        Slash,
        LParen,
        RParen,
        Comma,
        End
    }

    private readonly record struct Token(TokenKind Kind, string Text);

    private sealed class ParseFallbackException : Exception
    {
        public ParseFallbackException(string message) : base(message) { }
    }

    private static List<Token> Tokenize(string input)
    {
        var tokens = new List<Token>();
        int i = 0;

        while (i < input.Length)
        {
            char c = input[i];
            if (char.IsWhiteSpace(c))
            {
                i++;
                continue;
            }

            if (c == '{' && i + 1 < input.Length && input[i + 1] == '{')
            {
                int end = input.IndexOf("}}", i + 2, StringComparison.Ordinal);
                if (end < 0)
                {
                    throw new ParseFallbackException("Unclosed placeholder.");
                }

                string key = input.Substring(i + 2, end - (i + 2)).Trim();
                tokens.Add(new Token(TokenKind.Placeholder, key));
                i = end + 2;
                continue;
            }

            if (c == '\'' || c == '"')
            {
                char quote = c;
                i++;
                var sb = new StringBuilder();
                bool closed = false;
                while (i < input.Length)
                {
                    if (input[i] == '\\' && i + 1 < input.Length)
                    {
                        char escaped = input[i + 1];
                        sb.Append(escaped switch
                        {
                            'n' => '\n',
                            'r' => '\r',
                            't' => '\t',
                            _ => escaped
                        });
                        i += 2;
                        continue;
                    }

                    if (input[i] == quote)
                    {
                        closed = true;
                        i++;
                        break;
                    }

                    sb.Append(input[i]);
                    i++;
                }

                if (!closed)
                {
                    throw new ParseFallbackException("Unterminated string literal.");
                }

                tokens.Add(new Token(TokenKind.String, sb.ToString()));
                continue;
            }

            if (char.IsDigit(c) || (c == '.' && i + 1 < input.Length && char.IsDigit(input[i + 1])))
            {
                int start = i;
                bool hasDot = false;
                while (i < input.Length && (char.IsDigit(input[i]) || (!hasDot && input[i] == '.')))
                {
                    if (input[i] == '.') hasDot = true;
                    i++;
                }

                tokens.Add(new Token(TokenKind.Number, input[start..i]));
                continue;
            }

            if (char.IsLetter(c) || c == '_')
            {
                int start = i;
                while (i < input.Length && (char.IsLetterOrDigit(input[i]) || input[i] == '_'))
                {
                    i++;
                }

                tokens.Add(new Token(TokenKind.Identifier, input[start..i]));
                continue;
            }

            switch (c)
            {
                case '+': tokens.Add(new Token(TokenKind.Plus, "+")); i++; break;
                case '-': tokens.Add(new Token(TokenKind.Minus, "-")); i++; break;
                case '*': tokens.Add(new Token(TokenKind.Star, "*")); i++; break;
                case '/': tokens.Add(new Token(TokenKind.Slash, "/")); i++; break;
                case '(': tokens.Add(new Token(TokenKind.LParen, "(")); i++; break;
                case ')': tokens.Add(new Token(TokenKind.RParen, ")")); i++; break;
                case ',': tokens.Add(new Token(TokenKind.Comma, ",")); i++; break;
                default:
                    throw new ParseFallbackException($"Unexpected character '{c}'.");
            }
        }

        tokens.Add(new Token(TokenKind.End, string.Empty));
        return tokens;
    }

    private sealed class Parser
    {
        private readonly List<Token> _tokens;
        private readonly WorkflowInstance _instance;
        private readonly JsonObject _workingVars;
        private readonly string _executionKey;
        private readonly DateTime _utcNow;
        private int _pos;

        public Parser(
            List<Token> tokens,
            WorkflowInstance instance,
            JsonObject workingVars,
            string executionKey,
            DateTime utcNow)
        {
            _tokens = tokens;
            _instance = instance;
            _workingVars = workingVars;
            _executionKey = executionKey;
            _utcNow = utcNow;
        }

        private Token Current => _tokens[_pos];
        public bool IsAtEnd => Current.Kind == TokenKind.End;

        public object? ParseExpression() => ParseAdditive();

        private object? ParseAdditive()
        {
            object? left = ParseMultiplicative();

            while (Current.Kind is TokenKind.Plus or TokenKind.Minus)
            {
                var op = Current.Kind;
                _pos++;
                object? right = ParseMultiplicative();

                if (op == TokenKind.Plus)
                {
                    if (TryAsDecimal(left, out var lDec) && TryAsDecimal(right, out var rDec))
                    {
                        left = lDec + rDec;
                    }
                    else
                    {
                        left = FormatValueAsString(left) + FormatValueAsString(right);
                    }
                }
                else
                {
                    decimal lDec = RequireDecimal(left, "'-'");
                    decimal rDec = RequireDecimal(right, "'-'");
                    left = lDec - rDec;
                }
            }

            return left;
        }

        private object? ParseMultiplicative()
        {
            object? left = ParseUnary();

            while (Current.Kind is TokenKind.Star or TokenKind.Slash)
            {
                var op = Current.Kind;
                _pos++;
                object? right = ParseUnary();

                decimal lDec = RequireDecimal(left, op == TokenKind.Star ? "'*'" : "'/'");
                decimal rDec = RequireDecimal(right, op == TokenKind.Star ? "'*'" : "'/'");

                if (op == TokenKind.Star)
                {
                    left = lDec * rDec;
                }
                else
                {
                    if (rDec == 0m)
                    {
                        throw new DivideByZeroException("Division by zero in SetVariable expression.");
                    }

                    left = lDec / rDec;
                }
            }

            return left;
        }

        private object? ParseUnary()
        {
            if (Current.Kind == TokenKind.Plus)
            {
                _pos++;
                return RequireDecimal(ParseUnary(), "unary '+'");
            }

            if (Current.Kind == TokenKind.Minus)
            {
                _pos++;
                return -RequireDecimal(ParseUnary(), "unary '-'");
            }

            return ParsePrimary();
        }

        private object? ParsePrimary()
        {
            switch (Current.Kind)
            {
                case TokenKind.Number:
                {
                    string raw = Current.Text;
                    _pos++;
                    if (!decimal.TryParse(raw, NumberStyles.Number, CultureInfo.InvariantCulture, out var num))
                    {
                        throw new InvalidOperationException($"Invalid numeric literal '{raw}'.");
                    }
                    return num;
                }

                case TokenKind.String:
                {
                    string s = Current.Text;
                    _pos++;
                    return s;
                }

                case TokenKind.Placeholder:
                {
                    string key = Current.Text;
                    _pos++;
                    if (TryResolveVariable(key, _instance, _workingVars, _executionKey, out var val))
                    {
                        return val;
                    }
                    return null;
                }

                case TokenKind.LParen:
                {
                    _pos++;
                    object? inner = ParseExpression();
                    if (Current.Kind != TokenKind.RParen)
                    {
                        throw new InvalidOperationException("Missing closing parenthesis ')' in expression.");
                    }
                    _pos++;
                    return inner;
                }

                case TokenKind.Identifier:
                {
                    string ident = Current.Text;
                    _pos++;

                    if (Current.Kind == TokenKind.LParen)
                    {
                        return ParseFunctionCall(ident);
                    }

                    if (ident.Equals("true", StringComparison.OrdinalIgnoreCase)) return true;
                    if (ident.Equals("false", StringComparison.OrdinalIgnoreCase)) return false;
                    if (ident.Equals("null", StringComparison.OrdinalIgnoreCase)) return null;

                    throw new ParseFallbackException($"Bare identifier '{ident}' treated as literal string.");
                }

                default:
                    throw new ParseFallbackException($"Unexpected token '{Current.Text}'.");
            }
        }

        private object? ParseFunctionCall(string funcName)
        {
            _pos++; // consume '('
            var args = new List<object?>();

            if (Current.Kind != TokenKind.RParen)
            {
                while (true)
                {
                    args.Add(ParseExpression());
                    if (Current.Kind == TokenKind.Comma)
                    {
                        _pos++;
                        continue;
                    }
                    break;
                }
            }

            if (Current.Kind != TokenKind.RParen)
            {
                throw new InvalidOperationException($"Missing closing parenthesis for function '{funcName}'.");
            }
            _pos++; // consume ')'

            return funcName.ToLowerInvariant() switch
            {
                "now" => EvalNow(args),
                "adddays" => EvalAddDays(args),
                "addhours" => EvalAddHours(args),
                "addminutes" => EvalAddMinutes(args),
                _ => throw new InvalidOperationException($"Unsupported function '{funcName}' in SetVariable expression.")
            };
        }

        private DateTime EvalNow(List<object?> args)
        {
            if (args.Count != 0)
            {
                throw new InvalidOperationException("Function 'now()' takes 0 arguments.");
            }
            return DateTime.SpecifyKind(_utcNow, DateTimeKind.Utc);
        }

        private static DateTime EvalAddDays(List<object?> args)
        {
            if (args.Count != 2)
            {
                throw new InvalidOperationException("Function 'addDays(date, days)' requires 2 arguments.");
            }
            DateTime baseDate = RequireDateTime(args[0], "addDays");
            decimal days = RequireDecimal(args[1], "addDays");
            return DateTime.SpecifyKind(baseDate.AddDays((double)days), DateTimeKind.Utc);
        }

        private static DateTime EvalAddHours(List<object?> args)
        {
            if (args.Count != 2)
            {
                throw new InvalidOperationException("Function 'addHours(date, hours)' requires 2 arguments.");
            }
            DateTime baseDate = RequireDateTime(args[0], "addHours");
            decimal hours = RequireDecimal(args[1], "addHours");
            return DateTime.SpecifyKind(baseDate.AddHours((double)hours), DateTimeKind.Utc);
        }

        private static DateTime EvalAddMinutes(List<object?> args)
        {
            if (args.Count != 2)
            {
                throw new InvalidOperationException("Function 'addMinutes(date, minutes)' requires 2 arguments.");
            }
            DateTime baseDate = RequireDateTime(args[0], "addMinutes");
            decimal minutes = RequireDecimal(args[1], "addMinutes");
            return DateTime.SpecifyKind(baseDate.AddMinutes((double)minutes), DateTimeKind.Utc);
        }

        private static bool TryAsDecimal(object? value, out decimal result)
        {
            switch (value)
            {
                case decimal d:
                    result = d;
                    return true;
                case int i:
                    result = i;
                    return true;
                case long l:
                    result = l;
                    return true;
                case double dbl:
                    result = (decimal)dbl;
                    return true;
                default:
                    result = 0m;
                    return false;
            }
        }

        private static decimal RequireDecimal(object? value, string context)
        {
            if (TryAsDecimal(value, out var dec))
            {
                return dec;
            }

            if (value is string s && decimal.TryParse(s, NumberStyles.Number, CultureInfo.InvariantCulture, out var parsed))
            {
                return parsed;
            }

            throw new InvalidOperationException($"Expected a numeric value for {context}, got '{value ?? "null"}'.");
        }

        private static DateTime RequireDateTime(object? value, string context)
        {
            if (value is DateTime dt)
            {
                return DateTime.SpecifyKind(dt.ToUniversalTime(), DateTimeKind.Utc);
            }

            if (value is string s && DateTime.TryParse(s, CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out var parsed))
            {
                return DateTime.SpecifyKind(parsed.ToUniversalTime(), DateTimeKind.Utc);
            }

            throw new InvalidOperationException($"Expected a valid date/ISO-8601 value for {context}, got '{value ?? "null"}'.");
        }
    }
}
