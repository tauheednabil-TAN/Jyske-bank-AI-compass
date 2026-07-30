using AiCompass.Api;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSingleton(sp =>
{
    var config = sp.GetRequiredService<IConfiguration>();
    var options = new GeminiOptions();
    config.GetSection("Gemini").Bind(options);
    // Environment variable wins, so the key can be injected by the platform
    // (Key Vault reference, container secret) without touching appsettings.
    var fromEnv = Environment.GetEnvironmentVariable("GEMINI_API_KEY");
    if (!string.IsNullOrWhiteSpace(fromEnv)) options.ApiKey = fromEnv;
    return options;
});

builder.Services.AddHttpClient<GeminiClient>();
builder.Services.AddSingleton<IAuditSink, InMemoryAuditSink>();
builder.Services.AddScoped<TriageService>();

var app = builder.Build();

// Correlation id on every request, echoed in the response and stamped into
// every log line and audit entry. Without it a failed triage in production is
// an unattributable line in a log file.
app.Use(async (context, next) =>
{
    var correlationId = context.Request.Headers["x-correlation-id"].FirstOrDefault();
    if (string.IsNullOrWhiteSpace(correlationId)) correlationId = Guid.NewGuid().ToString("N")[..12];

    context.Items["CorrelationId"] = correlationId;
    context.Response.Headers["x-correlation-id"] = correlationId;

    var logger = context.RequestServices.GetRequiredService<ILoggerFactory>()
        .CreateLogger("AiCompass.Request");
    using (logger.BeginScope(new Dictionary<string, object> { ["CorrelationId"] = correlationId }))
    {
        await next();
    }
});

app.MapGet("/api/health", (GeminiClient gemini) => Results.Ok(new
{
    status = "ok",
    service = "ai-compass-api",
    promptVersion = Models.PromptVersion,
    reasoningModel = Models.Reasoning,
    fastModel = Models.Fast,
    modelConfigured = gemini.IsConfigured,
    ruleCount = AiActClassifier.Rules.Count
}));

/// <remarks>
/// The same triage the browser performs, with one difference that is the entire
/// point of this project: the API key never leaves the server.
/// </remarks>
app.MapPost("/api/triage", async (
    TriageRequest request,
    TriageService triage,
    HttpContext http,
    ILogger<Program> logger,
    CancellationToken ct) =>
{
    var correlationId = (string)(http.Items["CorrelationId"] ?? "unknown");

    if (string.IsNullOrWhiteSpace(request.Description) || request.Description.Trim().Length < 20)
    {
        return Results.BadRequest(new ProblemResponse(
            "invalid_request",
            "description must be at least 20 characters.",
            correlationId));
    }

    try
    {
        var result = await triage.TriageAsync(request, correlationId, ct);
        return Results.Ok(result);
    }
    catch (InvalidOperationException ex)
    {
        logger.LogError(ex, "Triage failed correlationId={CorrelationId}", correlationId);
        return Results.Json(
            new ProblemResponse("model_error", ex.Message, correlationId),
            statusCode: StatusCodes.Status502BadGateway);
    }
    catch (HttpRequestException ex)
    {
        logger.LogError(ex, "Upstream model call failed correlationId={CorrelationId}", correlationId);
        return Results.Json(
            new ProblemResponse("upstream_error", ex.Message, correlationId),
            statusCode: StatusCodes.Status502BadGateway);
    }
});

/// <remarks>
/// Classification without a model call. Useful on its own — it lets a compliance
/// reviewer exercise the rule layer directly, and it makes the escalate-only
/// contract testable end to end without spending a token.
/// </remarks>
app.MapPost("/api/classify", (ClassifyRequest request, HttpContext http) =>
{
    var correlationId = (string)(http.Items["CorrelationId"] ?? "unknown");
    var result = AiActClassifier.Classify(
        request.Text ?? "",
        AiActClassifier.ParseSensitivity(request.DataSensitivity),
        AiActClassifier.ParseTier(request.ModelTier));

    return Results.Ok(new
    {
        correlationId,
        tier = AiActClassifier.Lower(result.Tier),
        articles = result.Articles,
        appliesFrom = result.AppliesFrom,
        appliesFromLabel = result.AppliesFromLabel,
        rationale = result.Rationale,
        humanOversight = AiActClassifier.Lower(result.HumanOversight),
        gdprFlags = result.GdprFlags,
        dataSensitivity = AiActClassifier.Lower(result.DataSensitivity),
        matchedRuleIds = result.MatchedRuleIds,
        escalated = result.Escalated,
        escalatedFrom = result.EscalatedFrom is null ? null : AiActClassifier.Lower(result.EscalatedFrom.Value)
    });
});

app.Run();

public sealed record ClassifyRequest(string? Text, string? DataSensitivity, string? ModelTier);

/// <summary>Exposed so the xUnit project can spin the app up if it needs to.</summary>
public partial class Program;
