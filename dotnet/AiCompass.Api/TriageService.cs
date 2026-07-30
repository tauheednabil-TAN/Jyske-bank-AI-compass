namespace AiCompass.Api;

/// <summary>
/// The triage pipeline, in the same order as <c>src/lib/triage.ts</c>:
///   1. model produces an assessment — and is never asked for a citation
///   2. the deterministic rule layer runs over the same text and escalates
///   3. the score is computed from the POST-escalation tier
///   4. every step is written to the audit sink
/// </summary>
public sealed class TriageService
{
    private readonly GeminiClient _gemini;
    private readonly IAuditSink _audit;
    private readonly ILogger<TriageService> _logger;

    public TriageService(GeminiClient gemini, IAuditSink audit, ILogger<TriageService> logger)
    {
        _gemini = gemini;
        _audit = audit;
        _logger = logger;
    }

    private const string SystemInstruction =
        """
        You are an AI use case analyst in the AI, Cloud and Data Center of Excellence of a Danish retail bank. You qualify short, informal problem descriptions so a steering committee can decide what to fund.

        BEING CONSERVATIVE, PRECISELY
        - When the description is vague, LOWER YOUR CONFIDENCE rather than guessing a specific number. A confidence below 70 routes the assessment to a human, which is the correct outcome for a vague submission.
        - Never invent facts about the bank's systems, vendors, headcount or data.

        REGULATION — READ THIS CAREFULLY
        - Do NOT cite any article, annex or regulation number. A separate deterministic rule layer owns legal classification, and an invented citation is worse than no citation.
        - suggestedAiActTier is a judgement only. It is treated as a floor: a rule layer runs afterwards and can raise it but can never lower it. If uncertain, suggest the higher tier.
        - Do not mention dates on which obligations apply.

        OUTPUT
        - Return only the JSON object described by the schema. No commentary, no markdown fences.
        - titleEn is always English, titleDa always Danish. Write Danish as a Danish banker writes it.
        - Deterministic behaviour is required: apply the rules above in order and do not vary wording for stylistic effect.
        """;

    private static object Schema() => new
    {
        type = "object",
        additionalProperties = false,
        required = new[]
        {
            "titleEn", "titleDa", "problemRestatement", "businessValue", "confidenceValue",
            "implementationEffort", "confidenceEffort", "dataSensitivity", "suggestedAiActTier",
            "recommendedPattern", "suggestedHumanOversight", "estimatedHoursSavedPerMonth",
            "dependencies", "reasoning"
        },
        properties = new Dictionary<string, object>
        {
            ["titleEn"] = new { type = "string" },
            ["titleDa"] = new { type = "string" },
            ["problemRestatement"] = new { type = "string" },
            ["businessValue"] = new { type = "integer", minimum = 1, maximum = 5 },
            ["confidenceValue"] = new { type = "integer", minimum = 0, maximum = 100 },
            ["implementationEffort"] = new { type = "integer", minimum = 1, maximum = 5 },
            ["confidenceEffort"] = new { type = "integer", minimum = 0, maximum = 100 },
            ["dataSensitivity"] = new
            {
                type = "string",
                @enum = new[] { "public", "internal", "confidential", "personal", "special-category" }
            },
            ["suggestedAiActTier"] = new
            {
                type = "string",
                @enum = new[] { "minimal", "limited", "high", "prohibited" }
            },
            ["recommendedPattern"] = new
            {
                type = "string",
                @enum = new[]
                {
                    "retrieval-assistant", "draft-generation", "classification",
                    "extraction", "agentic-workflow", "not-suitable-for-ai"
                }
            },
            ["suggestedHumanOversight"] = new
            {
                type = "string",
                @enum = new[] { "human-in-the-loop", "human-on-the-loop", "human-in-command" }
            },
            ["estimatedHoursSavedPerMonth"] = new { type = "number", minimum = 0, maximum = 2000 },
            ["dependencies"] = new { type = "array", items = new { type = "string" } },
            ["reasoning"] = new { type = "string" }
        }
    };

    public async Task<TriageResponse> TriageAsync(
        TriageRequest request, string correlationId, CancellationToken ct = default)
    {
        var prompt = string.Join("\n", new[]
        {
            $"Department: {request.Department}",
            $"Requested output language: {(request.Language == "da" ? "Danish" : "English")}",
            "",
            "Problem description, in the submitter's own words:",
            request.Description.Trim()
        });

        var model = await _gemini.CreateJsonAsync<TriageModelOutput>(
            Models.Reasoning, prompt, SystemInstruction, Schema(), "medium", correlationId, ct);

        var createdAt = DateTimeOffset.UtcNow.ToString("O");
        var ruleText = string.Join("\n", request.Description, model.TitleEn, model.TitleDa);

        var ruled = AiActClassifier.Classify(
            ruleText,
            AiActClassifier.ParseSensitivity(model.DataSensitivity),
            AiActClassifier.ParseTier(model.SuggestedAiActTier),
            AiActClassifier.ParseOversight(model.SuggestedHumanOversight));

        var businessValue = Clamp(model.BusinessValue, 1, 5);
        var effort = Clamp(model.ImplementationEffort, 1, 5);
        var confidenceValue = Clamp(model.ConfidenceValue, 0, 100);
        var confidenceEffort = Clamp(model.ConfidenceEffort, 0, 100);

        var audit = new List<AuditEntry>
        {
            new(createdAt, "ai", "Triage assessment generated", Models.Reasoning, Models.PromptVersion),
            new(
                createdAt,
                "ai",
                ruled.Escalated
                    ? $"Deterministic rule layer escalated the AI Act tier ({string.Join(", ", ruled.MatchedRuleIds)})"
                    : "Deterministic rule layer applied — no escalation required",
                null,
                Models.PromptVersion,
                ruled.Escalated ? AiActClassifier.Lower(ruled.EscalatedFrom!.Value) : null,
                ruled.Escalated ? AiActClassifier.Lower(ruled.Tier) : null)
        };

        if (ruled.SensitivityEscalated)
        {
            audit.Add(new AuditEntry(
                createdAt, "ai", "Deterministic rule layer raised the data sensitivity floor",
                null, Models.PromptVersion,
                model.DataSensitivity, AiActClassifier.Lower(ruled.DataSensitivity)));
        }

        await _audit.WriteAsync(correlationId, audit, ct);

        if (ruled.Escalated)
        {
            _logger.LogWarning(
                "Rule layer escalated {From} -> {To} rules={Rules} correlationId={CorrelationId}",
                AiActClassifier.Lower(ruled.EscalatedFrom!.Value),
                AiActClassifier.Lower(ruled.Tier),
                string.Join(",", ruled.MatchedRuleIds),
                correlationId);
        }

        var reviewReasons = ReviewReasons(ruled.Tier, confidenceValue, confidenceEffort, ruled.DataSensitivity);

        return new TriageResponse(
            Id: $"uc_{Guid.NewGuid():N}"[..16],
            CorrelationId: correlationId,
            TitleEn: model.TitleEn,
            TitleDa: model.TitleDa,
            ProblemRestatement: model.ProblemRestatement,
            RawDescription: request.Description.Trim(),
            Department: request.Department,
            CreatedAt: createdAt,
            BusinessValue: businessValue,
            ImplementationEffort: effort,
            ConfidenceValue: confidenceValue,
            ConfidenceEffort: confidenceEffort,
            DataSensitivity: AiActClassifier.Lower(ruled.DataSensitivity),
            AiActTier: AiActClassifier.Lower(ruled.Tier),
            AiActArticles: ruled.Articles,
            AiActAppliesFrom: ruled.AppliesFrom,
            AiActRationale: ruled.Rationale,
            RecommendedPattern: model.RecommendedPattern,
            HumanOversight: AiActClassifier.Lower(ruled.HumanOversight),
            GdprFlags: ruled.GdprFlags,
            Dependencies: model.Dependencies,
            QuickWinScore: AiActClassifier.ComputeQuickWinScore(businessValue, effort, ruled.Tier),
            ReviewStatus: "ai-suggested",
            RequiresHumanReview: reviewReasons.Count > 0,
            ReviewReasons: reviewReasons,
            Escalation: ruled.Escalated
                ? new EscalationRecord(
                    AiActClassifier.Lower(ruled.EscalatedFrom!.Value),
                    AiActClassifier.Lower(ruled.Tier),
                    ruled.MatchedRuleIds)
                : null,
            EstimatedHoursSavedPerMonth: Math.Clamp(model.EstimatedHoursSavedPerMonth, 0, 2000),
            Reasoning: model.Reasoning,
            OutputLanguage: request.Language == "da" ? "da" : "en",
            AuditTrail: audit);
    }

    /// <summary>Mirrors <c>src/lib/review.ts</c>. The threshold is policy, not a magic number.</summary>
    public const int ReviewConfidenceThreshold = 70;

    public static List<string> ReviewReasons(
        AiActTier tier, int confidenceValue, int confidenceEffort, DataSensitivity sensitivity)
    {
        var reasons = new List<string>();

        if (tier == AiActTier.Prohibited)
        {
            reasons.Add("The deterministic rule layer matched a prohibited practice. This cannot proceed on a model's say-so.");
        }
        else if (tier == AiActTier.High)
        {
            reasons.Add("Classified high risk. Annex III obligations and an accountable owner have to be confirmed by a person.");
        }

        if (confidenceValue < ReviewConfidenceThreshold)
            reasons.Add($"Business value confidence is {confidenceValue}%, below the {ReviewConfidenceThreshold}% threshold.");
        if (confidenceEffort < ReviewConfidenceThreshold)
            reasons.Add($"Implementation effort confidence is {confidenceEffort}%, below the {ReviewConfidenceThreshold}% threshold.");
        if (sensitivity == DataSensitivity.SpecialCategory)
            reasons.Add("Special-category personal data is implicated, so the GDPR Art. 9 analysis has to be settled first.");

        return reasons;
    }

    private static int Clamp(int value, int min, int max) => Math.Clamp(value, min, max);
}
