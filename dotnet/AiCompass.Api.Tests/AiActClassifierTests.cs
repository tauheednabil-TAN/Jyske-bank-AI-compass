using AiCompass.Api;
using Xunit;

namespace AiCompass.Api.Tests;

/// <summary>
/// Mirrors <c>src/lib/aiact.test.ts</c> case for case.
///
/// The purpose is not additional coverage of the C# code — it is evidence that
/// the two implementations agree. If the TypeScript and the C# rule layers ever
/// diverge, the classification is a property of a front end rather than of the
/// system, and the control is worth much less than it looks.
/// </summary>
public class AiActClassifierTests
{
    private static ClassificationResult Classify(
        string text,
        DataSensitivity sensitivity = DataSensitivity.Internal,
        AiActTier modelTier = AiActTier.Minimal)
        => AiActClassifier.Classify(text, sensitivity, modelTier);

    /* ---------------- Annex III high-risk — 2 December 2027 --------------- */

    [Fact]
    public void CreditworthinessEscalatesToHighRisk()
    {
        var r = Classify(
            "Automate the creditworthiness assessment for personal loan applications so advisers get a recommendation instantly.",
            DataSensitivity.Personal,
            AiActTier.Limited);

        Assert.Equal(AiActTier.High, r.Tier);
        Assert.Contains("Annex III 5(b)", r.Articles);
        Assert.Equal("2027-12-02", r.AppliesFrom);
        Assert.Equal(HumanOversight.HumanInTheLoop, r.HumanOversight);
        Assert.True(r.Escalated);
        Assert.Equal(AiActTier.Limited, r.EscalatedFrom);
    }

    [Theory]
    [InlineData("Vi vil automatisere kreditvurdering af privatkunder.")]
    [InlineData("Udkast til kreditindstilling for erhvervskunder.")]
    [InlineData("Automatisk kreditscoring af nye ansøgere")]
    public void RecognisesDanishCreditTerms(string text)
    {
        var r = Classify(text);
        Assert.Equal(AiActTier.High, r.Tier);
        Assert.Contains("credit-scoring", r.MatchedRuleIds);
    }

    [Fact]
    public void DoesNotFireOnMortgagePaperworkAlone()
    {
        var r = Classify(
            "Extract the property valuation and deed details from scanned mortgage case files so the adviser does not retype them.");
        Assert.DoesNotContain("credit-scoring", r.MatchedRuleIds);
    }

    [Fact]
    public void LifeInsurancePricingIsHighRisk()
    {
        var r = Classify(
            "Support risk assessment and pricing for life insurance policies sold through the branch network.",
            DataSensitivity.Personal);

        Assert.Equal(AiActTier.High, r.Tier);
        Assert.Contains("Annex III 5(c)", r.Articles);
        Assert.Equal(RegulatoryDates.AnnexIII, r.AppliesFrom);
    }

    [Fact]
    public void CvScreeningIsHighRisk()
    {
        var r = Classify(
            "Screen incoming job applications and shortlist candidates for the graduate programme.",
            DataSensitivity.Personal);

        Assert.Equal(AiActTier.High, r.Tier);
        Assert.Contains("Annex III 4", r.Articles);
        Assert.Equal("2027-12-02", r.AppliesFrom);
        Assert.True(r.Escalated);
    }

    [Theory]
    [InlineData("Automatisk screening af ansøgninger til ledige stillinger")]
    [InlineData("Beslutningsstøtte ved forfremmelse af medarbejdere")]
    [InlineData("Draft a performance evaluation summary for each adviser.")]
    public void RecognisesEmploymentDecisions(string text)
    {
        Assert.Contains("employment-decisions", Classify(text).MatchedRuleIds);
    }

    [Fact]
    public void DoesNotFireOnOnboardingChecklists()
    {
        var r = Classify("Generate the onboarding checklist for a new colleague joining IT Operations.");
        Assert.DoesNotContain("employment-decisions", r.MatchedRuleIds);
    }

    /* ------------------- Art. 5 prohibitions — in force ------------------- */

    [Fact]
    public void EmployeeEmotionInferenceIsProhibited()
    {
        var r = Classify(
            "Analyse call centre recordings to detect frustration and stress in our advisers' voices and flag who needs coaching.",
            DataSensitivity.Personal,
            AiActTier.High);

        Assert.Equal(AiActTier.Prohibited, r.Tier);
        Assert.Contains("Art. 5(1)(f)", r.Articles);
        Assert.Equal(RegulatoryDates.Prohibitions, r.AppliesFrom);
    }

    [Fact]
    public void CustomerEmotionRecognitionIsHighRiskNotProhibited()
    {
        // Art. 5(1)(f) is expressly limited to workplace and education contexts.
        // Citing it for a customer-facing system would be a wrong citation.
        var r = Classify(
            "Emotion recognition on customer video calls to gauge how clients feel about a product pitch.",
            DataSensitivity.SpecialCategory);

        Assert.Equal(AiActTier.High, r.Tier);
        Assert.Contains("Annex III 1(c)", r.Articles);
        Assert.DoesNotContain("Art. 5(1)(f)", r.Articles);
    }

    [Fact]
    public void SocialScoringIsProhibited()
    {
        var r = Classify(
            "Build a general trustworthiness score for all customers based on their behaviour across products and use it to decide who gets offers.",
            DataSensitivity.Personal,
            AiActTier.High);

        Assert.Equal(AiActTier.Prohibited, r.Tier);
        Assert.Contains("Art. 5(1)(c)", r.Articles);
    }

    [Fact]
    public void BiometricCategorisationIsProhibited()
    {
        var r = Classify(
            "Infer ethnicity and religion from customer photographs so marketing can tailor campaigns.",
            DataSensitivity.SpecialCategory);

        Assert.Equal(AiActTier.Prohibited, r.Tier);
        Assert.Contains("Art. 5(1)(g)", r.Articles);
    }

    /* ------------- Art. 50 transparency — 2 August 2026, not deferred ----- */

    [Fact]
    public void CustomerFacingChatbotIsLimitedRiskFromAugust2026()
    {
        var r = Classify(
            "A chatbot on our public website that answers customer questions about fees and opening hours.",
            DataSensitivity.Public);

        Assert.Equal(AiActTier.Limited, r.Tier);
        Assert.Contains("Art. 50", r.Articles);
        Assert.Equal("2026-08-02", r.AppliesFrom);
    }

    [Theory]
    [InlineData("Draft replies to customer enquiries about pension rules")]
    [InlineData("Udkast til svar på kundehenvendelser i Retail Banking")]
    [InlineData("Generere velkomstbrev til nye kunder ved oprettelse")]
    public void RecognisesCustomerFacingContentInBothLanguages(string text)
    {
        Assert.Contains("art50-customer-facing", Classify(text).MatchedRuleIds);
    }

    [Fact]
    public void AnnexIIIDateWinsAsHeadlineWhenBothDutiesAttach()
    {
        var r = Classify(
            "Assess creditworthiness and send the outcome as a letter to customers automatically.",
            DataSensitivity.Personal);

        Assert.Equal(AiActTier.High, r.Tier);
        Assert.Equal("2027-12-02", r.AppliesFrom);
        Assert.Contains("Annex III 5(b)", r.Articles);
        Assert.Contains("Art. 50", r.Articles);
    }

    /* ------------------------------- GDPR --------------------------------- */

    [Fact]
    public void PersonalDataRaisesArticles6And22And35()
    {
        var flags = AiActClassifier.GdprFlagsFor(DataSensitivity.Personal);
        Assert.Contains(flags, f => f.StartsWith("GDPR Art. 6"));
        Assert.Contains(flags, f => f.StartsWith("GDPR Art. 22"));
        Assert.Contains(flags, f => f.StartsWith("GDPR Art. 35"));
    }

    [Fact]
    public void SpecialCategoryAddsArticle9()
    {
        var flags = AiActClassifier.GdprFlagsFor(DataSensitivity.SpecialCategory);
        Assert.Contains(flags, f => f.StartsWith("GDPR Art. 9"));
        Assert.Equal(4, flags.Count);
    }

    [Fact]
    public void InternalNonPersonalDataRaisesNoFlags()
    {
        Assert.Empty(AiActClassifier.GdprFlagsFor(DataSensitivity.Internal));
    }

    [Fact]
    public void SensitivityFloorRisesWhenTextNamesPersonalData()
    {
        var r = Classify(
            "Match customer records against the register using the CPR-nummer to spot duplicates.");

        Assert.Equal(DataSensitivity.Personal, r.DataSensitivity);
        Assert.True(r.SensitivityEscalated);
        Assert.NotEmpty(r.GdprFlags);
    }

    /* --------------------- The escalate-only constraint ------------------- */

    [Fact]
    public void OverrulesAModelThatUnderClassified()
    {
        var r = Classify("Automatic credit scoring of new applicants.", DataSensitivity.Personal);
        Assert.Equal(AiActTier.High, r.Tier);
        Assert.True(r.Escalated);
        Assert.Contains("escalated this from minimal to high", r.Rationale);
    }

    [Fact]
    public void NeverLowersATierTheModelSetHigher()
    {
        var r = Classify(
            "Summarise internal meeting notes for the IT Operations team.",
            DataSensitivity.Internal,
            AiActTier.High);

        Assert.Equal(AiActTier.High, r.Tier);
        Assert.False(r.Escalated);
    }

    [Fact]
    public void BenignInternalUseCaseIsMinimalWithNoCitations()
    {
        var r = Classify("Summarise internal meeting notes for the IT Operations team.");
        Assert.Equal(AiActTier.Minimal, r.Tier);
        Assert.Empty(r.Articles);
        Assert.Equal("", r.AppliesFrom);
        Assert.Empty(r.MatchedRuleIds);
    }

    [Fact]
    public void TierOrderingIsCorrect()
    {
        Assert.Equal(AiActTier.Limited, AiActClassifier.MaxTier(AiActTier.Minimal, AiActTier.Limited));
        Assert.Equal(AiActTier.High, AiActClassifier.MaxTier(AiActTier.High, AiActTier.Limited));
        Assert.Equal(AiActTier.Prohibited, AiActClassifier.MaxTier(AiActTier.High, AiActTier.Prohibited));
    }

    [Fact]
    public void EveryRuleRaisesTheFloorItDeclares()
    {
        foreach (var rule in AiActClassifier.Rules)
        {
            var r = Classify(SampleTextFor(rule.Id));
            Assert.True(
                r.Tier >= rule.Tier,
                $"rule {rule.Id} did not raise the floor: got {r.Tier}, expected at least {rule.Tier}");
        }
    }

    /* ------------------------------ Scoring ------------------------------- */

    [Theory]
    [InlineData(5, 2, AiActTier.Minimal, 8)]
    [InlineData(5, 2, AiActTier.Limited, 7)]
    [InlineData(5, 2, AiActTier.High, 5)]
    [InlineData(5, 2, AiActTier.Prohibited, -91)]
    public void QuickWinScoreAppliesTheRiskPenalty(int value, int effort, AiActTier tier, int expected)
    {
        Assert.Equal(expected, AiActClassifier.ComputeQuickWinScore(value, effort, tier));
    }

    [Fact]
    public void ProhibitedRanksBelowEveryPermittedCase()
    {
        var bestProhibited = AiActClassifier.ComputeQuickWinScore(5, 1, AiActTier.Prohibited);
        var worstAllowed = AiActClassifier.ComputeQuickWinScore(1, 5, AiActTier.High);
        Assert.True(bestProhibited < worstAllowed);
    }

    /* -------------------------- Regulatory calendar ----------------------- */

    [Fact]
    public void UsesThePostDigitalOmnibusDates()
    {
        Assert.Equal("2027-12-02", RegulatoryDates.AnnexIII);
        Assert.Equal("2028-08-02", RegulatoryDates.AnnexI);
        Assert.Equal("2026-08-02", RegulatoryDates.Transparency);
        Assert.Equal("2025-02-02", RegulatoryDates.Prohibitions);
    }

    [Fact]
    public void NeverDatesAnAnnexIIIObligationToAugust2026()
    {
        foreach (var rule in AiActClassifier.Rules)
        {
            if (rule.Articles.Any(a => a.StartsWith("Annex III")))
            {
                Assert.True(
                    rule.AppliesFrom == "2027-12-02",
                    $"{rule.Id} has a stale Annex III date: {rule.AppliesFrom}");
            }
        }
    }

    /* --------------------------- Review threshold ------------------------- */

    [Fact]
    public void HighRiskAlwaysRoutesToAHuman()
    {
        var reasons = TriageService.ReviewReasons(AiActTier.High, 95, 95, DataSensitivity.Internal);
        Assert.NotEmpty(reasons);
    }

    [Fact]
    public void LowConfidenceRoutesToAHumanEvenAtMinimalRisk()
    {
        var reasons = TriageService.ReviewReasons(AiActTier.Minimal, 65, 95, DataSensitivity.Internal);
        Assert.Single(reasons);
        Assert.Contains("Business value confidence is 65%", reasons[0]);
    }

    [Fact]
    public void ConfidentMinimalRiskCaseNeedsNoReview()
    {
        Assert.Empty(TriageService.ReviewReasons(AiActTier.Minimal, 90, 90, DataSensitivity.Internal));
    }

    private static string SampleTextFor(string id) => id switch
    {
        "emotion-inference-workplace" => "Detect stress levels in employee voice recordings.",
        "social-scoring" => "A trustworthiness score for every customer.",
        "biometric-categorisation" => "Infer religion from customer photographs.",
        "credit-scoring" => "Creditworthiness assessment for consumer lending.",
        "insurance-pricing" => "Pricing for life insurance policies.",
        "employment-decisions" => "CV screening for open vacancies.",
        "emotion-inference-customers" => "Emotion recognition on customer video calls.",
        "art50-customer-facing" => "A chatbot for customers on the public website.",
        _ => throw new ArgumentException($"No sample text for rule {id} — add one.", nameof(id))
    };
}
