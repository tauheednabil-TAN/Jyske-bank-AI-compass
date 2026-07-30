using System.Text.Json.Serialization;

namespace AiCompass.Api;

public sealed record TriageRequest(
    string Description,
    string Department,
    string Language);

/// <summary>
/// What the model is asked for — note the absence of any citation or date field.
/// Legal classification is the rule layer's job, exactly as in the browser
/// implementation. See <see cref="AiActClassifier"/>.
/// </summary>
public sealed class TriageModelOutput
{
    [JsonPropertyName("titleEn")] public string TitleEn { get; set; } = "";
    [JsonPropertyName("titleDa")] public string TitleDa { get; set; } = "";
    [JsonPropertyName("problemRestatement")] public string ProblemRestatement { get; set; } = "";
    [JsonPropertyName("businessValue")] public int BusinessValue { get; set; } = 3;
    [JsonPropertyName("confidenceValue")] public int ConfidenceValue { get; set; } = 50;
    [JsonPropertyName("implementationEffort")] public int ImplementationEffort { get; set; } = 3;
    [JsonPropertyName("confidenceEffort")] public int ConfidenceEffort { get; set; } = 50;
    [JsonPropertyName("dataSensitivity")] public string DataSensitivity { get; set; } = "internal";
    [JsonPropertyName("suggestedAiActTier")] public string SuggestedAiActTier { get; set; } = "minimal";
    [JsonPropertyName("recommendedPattern")] public string RecommendedPattern { get; set; } = "retrieval-assistant";
    [JsonPropertyName("suggestedHumanOversight")] public string SuggestedHumanOversight { get; set; } = "human-in-the-loop";
    [JsonPropertyName("estimatedHoursSavedPerMonth")] public double EstimatedHoursSavedPerMonth { get; set; }
    [JsonPropertyName("dependencies")] public List<string> Dependencies { get; set; } = new();
    [JsonPropertyName("reasoning")] public string Reasoning { get; set; } = "";
}

public sealed record AuditEntry(
    string Timestamp,
    string Actor,
    string Action,
    string? Model = null,
    string? PromptVersion = null,
    string? Before = null,
    string? After = null);

public sealed record TriageResponse(
    string Id,
    string CorrelationId,
    string TitleEn,
    string TitleDa,
    string ProblemRestatement,
    string RawDescription,
    string Department,
    string CreatedAt,
    int BusinessValue,
    int ImplementationEffort,
    int ConfidenceValue,
    int ConfidenceEffort,
    string DataSensitivity,
    string AiActTier,
    IReadOnlyList<string> AiActArticles,
    string AiActAppliesFrom,
    string AiActRationale,
    string RecommendedPattern,
    string HumanOversight,
    IReadOnlyList<string> GdprFlags,
    IReadOnlyList<string> Dependencies,
    int QuickWinScore,
    string ReviewStatus,
    bool RequiresHumanReview,
    IReadOnlyList<string> ReviewReasons,
    EscalationRecord? Escalation,
    double EstimatedHoursSavedPerMonth,
    string Reasoning,
    string OutputLanguage,
    IReadOnlyList<AuditEntry> AuditTrail);

public sealed record EscalationRecord(string From, string To, IReadOnlyList<string> RuleIds);

public sealed record ProblemResponse(string Error, string Detail, string CorrelationId);
