using System.Net.Http.Json;
using System.Text.Json;

namespace AiCompass.Api;

public sealed class GeminiOptions
{
    /// <summary>
    /// In production this is resolved from Azure Key Vault via
    /// <c>AddAzureKeyVault</c>, not from a config file. It is read from
    /// configuration here so the demo runs with a user-secret or an environment
    /// variable — the point being that it never reaches the browser either way.
    /// </summary>
    public string ApiKey { get; set; } = "";
    public string BaseUrl { get; set; } = "https://generativelanguage.googleapis.com/v1beta/";
}

public static class Models
{
    public const string Reasoning = "gemini-3.6-flash";
    public const string Fast = "gemini-3.5-flash-lite";
    public const string PromptVersion = "v1.0.0";
}

/// <summary>
/// Server-side Gemini call against the Interactions endpoint.
///
/// Mirrors <c>src/lib/gemini.ts</c>: no temperature / top_p / top_k, no
/// candidate_count, thinking_level rather than thinking_budget, and the response
/// text read from <c>outputText</c>.
/// </summary>
public sealed class GeminiClient
{
    private readonly HttpClient _http;
    private readonly GeminiOptions _options;
    private readonly ILogger<GeminiClient> _logger;

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public GeminiClient(HttpClient http, GeminiOptions options, ILogger<GeminiClient> logger)
    {
        _http = http;
        _options = options;
        _logger = logger;
        _http.BaseAddress = new Uri(_options.BaseUrl);
        _http.Timeout = TimeSpan.FromSeconds(60);
    }

    public bool IsConfigured => !string.IsNullOrWhiteSpace(_options.ApiKey);

    public async Task<T> CreateJsonAsync<T>(
        string model,
        string input,
        string systemInstruction,
        object schema,
        string thinkingLevel,
        string correlationId,
        CancellationToken ct = default)
    {
        if (!IsConfigured)
        {
            throw new InvalidOperationException(
                "No Gemini API key configured. Set Gemini:ApiKey (user-secrets, environment, or Key Vault).");
        }

        var body = new
        {
            model,
            input,
            system_instruction = systemInstruction,
            response_format = new
            {
                type = "text",
                mime_type = "application/json",
                schema
            },
            thinking_level = thinkingLevel
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, "interactions")
        {
            Content = JsonContent.Create(body, options: Json)
        };
        request.Headers.Add("x-goog-api-key", _options.ApiKey);
        request.Headers.Add("x-correlation-id", correlationId);

        _logger.LogInformation(
            "Calling model {Model} thinkingLevel={ThinkingLevel} correlationId={CorrelationId}",
            model, thinkingLevel, correlationId);

        using var response = await _http.SendAsync(request, ct);
        var raw = await response.Content.ReadAsStringAsync(ct);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning(
                "Model call failed status={Status} correlationId={CorrelationId}",
                (int)response.StatusCode, correlationId);
            throw new HttpRequestException($"Model call failed with {(int)response.StatusCode}: {Truncate(raw, 300)}");
        }

        using var doc = JsonDocument.Parse(raw);
        var text = doc.RootElement.TryGetProperty("outputText", out var outputText)
            ? outputText.GetString()
            : null;

        if (string.IsNullOrWhiteSpace(text))
        {
            throw new InvalidOperationException("Model returned an empty response.");
        }

        var cleaned = StripFences(text);
        var value = JsonSerializer.Deserialize<T>(cleaned, Json);
        if (value is null)
        {
            throw new InvalidOperationException($"Model returned text that is not valid JSON: {Truncate(cleaned, 180)}");
        }

        return value;
    }

    private static string StripFences(string text)
    {
        var trimmed = text.Trim();
        if (!trimmed.StartsWith("```", StringComparison.Ordinal)) return trimmed;
        var firstNewline = trimmed.IndexOf('\n');
        if (firstNewline < 0) return trimmed;
        var body = trimmed[(firstNewline + 1)..];
        var closing = body.LastIndexOf("```", StringComparison.Ordinal);
        return (closing >= 0 ? body[..closing] : body).Trim();
    }

    private static string Truncate(string value, int max) =>
        value.Length <= max ? value : value[..max] + "…";
}
