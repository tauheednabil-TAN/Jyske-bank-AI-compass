using System.Text.RegularExpressions;

namespace AiCompass.Api;

/// <summary>
/// A faithful C# port of <c>src/lib/aiact.ts</c>.
///
/// The duplication is deliberate and is the point of this project existing.
/// If the EU AI Act classification only lived in the browser bundle, it would be
/// a property of one front end. Reimplementing it here — same rules, same
/// citations, same dates, same escalate-only constraint — demonstrates that the
/// control is a property of the *system*, independent of language, runtime and
/// model provider. <c>AiActClassifierTests</c> mirrors the TypeScript test file
/// case for case, so the two implementations can be shown to agree.
///
/// Regulatory calendar, current as of the Digital Omnibus on AI (signed
/// 8 July 2026):
///   Art. 5 prohibitions / Art. 4 AI literacy ... in force since  2 Feb 2025
///   Art. 50 transparency ....................... applies from    2 Aug 2026
///   Annex III high-risk ........................ deferred to     2 Dec 2027
///   Annex I high-risk .......................... deferred to     2 Aug 2028
/// </summary>
public enum AiActTier
{
    Minimal = 0,
    Limited = 1,
    High = 2,
    Prohibited = 3
}

public enum HumanOversight
{
    HumanInCommand = 0,
    HumanOnTheLoop = 1,
    HumanInTheLoop = 2
}

public enum DataSensitivity
{
    Public = 0,
    Internal = 1,
    Confidential = 2,
    Personal = 3,
    SpecialCategory = 4
}

public static class RegulatoryDates
{
    public const string Prohibitions = "2025-02-02";
    public const string Transparency = "2026-08-02";
    public const string AnnexIII = "2027-12-02";
    public const string AnnexI = "2028-08-02";
}

public sealed record AiActRule(
    string Id,
    string Label,
    AiActTier Tier,
    IReadOnlyList<string> Articles,
    string AppliesFrom,
    string AppliesFromLabel,
    string Rationale,
    IReadOnlyList<Regex> Patterns,
    HumanOversight? RequiredOversight = null,
    IReadOnlyList<Regex>? ContextPatterns = null);

public sealed record ClassificationResult(
    AiActTier Tier,
    IReadOnlyList<string> Articles,
    string AppliesFrom,
    string AppliesFromLabel,
    string Rationale,
    HumanOversight HumanOversight,
    IReadOnlyList<string> GdprFlags,
    DataSensitivity DataSensitivity,
    IReadOnlyList<string> MatchedRuleIds,
    bool Escalated,
    AiActTier? EscalatedFrom,
    bool SensitivityEscalated);

public static class AiActClassifier
{
    private const RegexOptions Opts =
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant | RegexOptions.Compiled;

    private static Regex R(string pattern) => new(pattern, Opts);

    public static readonly IReadOnlyList<AiActRule> Rules = new List<AiActRule>
    {
        // ---------------------- Art. 5 — prohibited practices ----------------
        new(
            Id: "emotion-inference-workplace",
            Label: "Emotion inference about employees",
            Tier: AiActTier.Prohibited,
            Articles: new[] { "Art. 5(1)(f)" },
            AppliesFrom: RegulatoryDates.Prohibitions,
            AppliesFromLabel: "2 February 2025",
            Rationale:
                "Art. 5(1)(f) prohibits using AI systems to infer the emotions of a natural person in the workplace, outside narrow medical or safety purposes. Inferring stress, frustration or mood from an employee's voice or face falls inside that prohibition, and no risk-management measure makes it lawful. Note the scope of the definition: emotion recognition in the Act is built on biometric data, so sentiment classification of written text is a different question.",
            Patterns: new[]
            {
                R(@"emotion(al)?\s+(recognition|detection|inference|analysis|scoring)"),
                R(@"\b(detect|infer|measure|assess)\w*\s+(the\s+)?(emotions?|mood|stress levels?|frustration)"),
                R(@"voice\s+(stress|emotion|tone)\s+(analysis|detection)"),
                R(@"f(ø|oe)lelsesgenkendelse"),
                R(@"f(ø|oe)lelsesanalyse"),
                R(@"stemmeanalyse")
            },
            RequiredOversight: HumanOversight.HumanInTheLoop,
            ContextPatterns: new[]
            {
                R(@"\b(employee|employees|staff|worker|workers|colleague|agent|agents|adviser|advisor|advisers|advisors)\b"),
                R(@"call.?cent(re|er)"),
                R(@"medarbejder|ansatte|r(å|aa)dgiver|kundeservicemedarbejder"),
                R(@"workplace|arbejdsplads")
            }),

        new(
            Id: "social-scoring",
            Label: "Social scoring / general trustworthiness ranking",
            Tier: AiActTier.Prohibited,
            Articles: new[] { "Art. 5(1)(c)" },
            AppliesFrom: RegulatoryDates.Prohibitions,
            AppliesFromLabel: "2 February 2025",
            Rationale:
                "Art. 5(1)(c) prohibits evaluating or classifying natural persons over time based on social behaviour or personal characteristics where the resulting score leads to detrimental treatment in unrelated social contexts, or to treatment that is unjustified or disproportionate. This is distinct from a credit score built on financial data for a credit decision, which is high-risk rather than prohibited.",
            Patterns: new[]
            {
                R(@"social\s+scor(e|ing)"),
                R(@"citizen\s+scor(e|ing)"),
                R(@"trustworthiness\s+(score|scoring|rating|ranking|index)"),
                R(@"general\s+(behaviou?ral|social)\s+(score|scoring|rating|ranking)"),
                R(@"adf(æ|ae)rdsscore"),
                R(@"trov(æ|ae)rdighedsscore|trov(æ|ae)rdighedsvurdering"),
                R(@"borgerscore")
            },
            RequiredOversight: HumanOversight.HumanInTheLoop),

        new(
            Id: "biometric-categorisation",
            Label: "Biometric categorisation on sensitive attributes",
            Tier: AiActTier.Prohibited,
            Articles: new[] { "Art. 5(1)(g)" },
            AppliesFrom: RegulatoryDates.Prohibitions,
            AppliesFromLabel: "2 February 2025",
            Rationale:
                "Art. 5(1)(g) prohibits biometric categorisation systems that categorise natural persons individually to deduce or infer race, political opinions, trade union membership, religious or philosophical beliefs, sex life or sexual orientation. There is no legitimate-interest route around this.",
            Patterns: new[]
            {
                R(@"biometric\s+categoris|biometric\s+categoriz"),
                R(@"biometrisk\s+kategoriser"),
                R(@"\b(infer|deduce|determine|predict|derive)\w*\s+(a\s+)?(customer'?s?\s+|person'?s?\s+|their\s+)?(race|ethnicity|ethnic origin|religion|religious belief|political (opinion|affiliation)|sexual orientation|trade union)"),
                R(@"udlede.{0,30}(etnicitet|race|religion|politisk|seksuel orientering|fagforening)")
            }),

        // -------------------- Annex III — high-risk (2 Dec 2027) -------------
        new(
            Id: "credit-scoring",
            Label: "Creditworthiness evaluation or credit scoring",
            Tier: AiActTier.High,
            Articles: new[] { "Annex III 5(b)", "Art. 14", "Art. 26" },
            AppliesFrom: RegulatoryDates.AnnexIII,
            AppliesFromLabel: "2 December 2027",
            Rationale:
                "Annex III 5(b) classifies AI systems intended to evaluate the creditworthiness of natural persons or to establish their credit score as high-risk. As deployer the bank carries Art. 26 obligations, and Art. 14 requires oversight by people with the authority and competence to disregard the output. Two scoping points a human reviewer should confirm: Annex III 5(b) is limited to natural persons, and systems used to detect financial fraud are carved out.",
            Patterns: new[]
            {
                R(@"credit[-\s]?worthiness"),
                R(@"credit\s+scor(e|ing|es)"),
                R(@"credit\s+(assessment|decision|decisioning|rating of)"),
                R(@"credit\s+(memo|memorandum|recommendation|appraisal)"),
                R(@"\b(loan|lending|mortgage)\s+(approval|decision|eligibility|underwriting)"),
                R(@"kreditv(æ|ae)rdighed"),
                R(@"kreditvurdering"),
                R(@"kreditscor"),
                R(@"kreditindstilling"),
                R(@"l(å|aa)nebevilling|bevilling af l(å|aa)n")
            },
            RequiredOversight: HumanOversight.HumanInTheLoop),

        new(
            Id: "insurance-pricing",
            Label: "Life or health insurance risk assessment and pricing",
            Tier: AiActTier.High,
            Articles: new[] { "Annex III 5(c)", "Art. 14", "Art. 26" },
            AppliesFrom: RegulatoryDates.AnnexIII,
            AppliesFromLabel: "2 December 2027",
            Rationale:
                "Annex III 5(c) classifies AI systems used for risk assessment and pricing in relation to natural persons in the case of life and health insurance as high-risk. Where the same model also processes health data, the GDPR Art. 9 analysis has to be settled before the AI Act one.",
            Patterns: new[]
            {
                R(@"\b(life|health|accident|critical illness)\s+insurance"),
                R(@"insurance\s+(pricing|premium|premiums|underwriting|risk assessment)"),
                R(@"livsforsikring|sundhedsforsikring|ulykkesforsikring|helbredsforsikring"),
                R(@"forsikringspr(æ|ae)mie|pr(æ|ae)miefasts(æ|ae)ttelse|forsikringstegning")
            },
            RequiredOversight: HumanOversight.HumanInTheLoop),

        new(
            Id: "employment-decisions",
            Label: "Recruitment, selection or evaluation of workers",
            Tier: AiActTier.High,
            Articles: new[] { "Annex III 4", "Art. 14", "Art. 26" },
            AppliesFrom: RegulatoryDates.AnnexIII,
            AppliesFromLabel: "2 December 2027",
            Rationale:
                "Annex III 4 classifies AI used in employment and worker management as high-risk — recruitment and selection including the screening and filtering of applications, and decisions on promotion, termination, task allocation and the monitoring or evaluation of performance.",
            Patterns: new[]
            {
                R(@"\brecruit(ment|ing|er|ers)?\b"),
                R(@"\bcv[-\s]?(screen|scree|sort|rank|filter|parsing)"),
                R(@"(screen|shortlist|rank|filter|sift)\w*[^.]{0,25}\b(applicants?|applications?|candidates?|cvs?)\b"),
                R(@"job\s+applica(nt|tion)s?"),
                R(@"candidate\s+(screening|selection|shortlist|ranking|evaluation)"),
                R(@"promotion\s+(decision|recommendation)"),
                R(@"performance\s+(evaluation|review|appraisal|rating|scoring)"),
                R(@"employee\s+(monitoring|evaluation|ranking|surveillance)"),
                R(@"rekrutter"),
                R(@"cv[-\s]?screening|ans(ø|oe)gningsscreening"),
                R(@"(screening|sortering|udv(æ|ae)lgelse|rangering)\s+af\s+(job)?ans(ø|oe)gninger"),
                R(@"kandidatudv(æ|ae)lgelse|kandidatscreening"),
                R(@"forfremmelse"),
                R(@"pr(æ|ae)stationsvurdering|medarbejdervurdering|medarbejderevaluering")
            },
            RequiredOversight: HumanOversight.HumanInTheLoop),

        new(
            Id: "emotion-inference-customers",
            Label: "Emotion recognition directed at customers",
            Tier: AiActTier.High,
            Articles: new[] { "Annex III 1(c)", "Art. 50(3)", "Art. 14" },
            AppliesFrom: RegulatoryDates.AnnexIII,
            AppliesFromLabel: "2 December 2027",
            Rationale:
                "Emotion recognition aimed at customers rather than employees is not caught by the Art. 5(1)(f) prohibition, which is expressly limited to the workplace and education institutions. It is instead an Annex III 1(c) high-risk emotion recognition system, with the Art. 50(3) duty to inform the people exposed to it binding from 2 August 2026. Deliberately separated from the workplace rule: citing a prohibition that does not apply would be a worse error than citing none.",
            Patterns: new[]
            {
                R(@"emotion(al)?\s+(recognition|detection|inference|analysis|scoring)"),
                R(@"\b(detect|infer|measure|assess)\w*\s+(the\s+)?(emotions?|mood|stress levels?|frustration)"),
                R(@"voice\s+(stress|emotion|tone)\s+(analysis|detection)"),
                R(@"f(ø|oe)lelsesgenkendelse|f(ø|oe)lelsesanalyse")
            },
            RequiredOversight: HumanOversight.HumanInTheLoop,
            ContextPatterns: new[]
            {
                R(@"\b(customer|customers|client|clients|caller|callers)\b"),
                R(@"kunde|kunder|borger")
            }),

        // --------------------- Art. 50 — transparency (2 Aug 2026) -----------
        new(
            Id: "art50-customer-facing",
            Label: "Customer-facing interaction or AI-generated content sent to customers",
            Tier: AiActTier.Limited,
            Articles: new[] { "Art. 50" },
            AppliesFrom: RegulatoryDates.Transparency,
            AppliesFromLabel: "2 August 2026",
            Rationale:
                "Art. 50 transparency obligations were not deferred by the Digital Omnibus and bind from 2 August 2026. Where the system interacts directly with a person, that person must be told they are dealing with AI; where it generates content that reaches the customer, marking and disclosure duties apply, with a four-month grace period to 2 December 2026 for systems already on the market. Which limb applies is a question for Legal, not for this classifier.",
            Patterns: new[]
            {
                R(@"chat\s?bot"),
                R(@"customer[-\s]facing"),
                R(@"(draft|generate|write|compose|suggest|reply|respond|answer)\w*[^.]{0,50}\b(to\s+)?(customers?|clients?)\b"),
                R(@"\b(email|e-mail|letter|letters|message|messages|response|responses|reply|replies)\b[^.]{0,30}\b(to\s+)?(customers?|clients?)\b"),
                R(@"customer\s+(enquir|inquir|correspondence|communication)"),
                R(@"sent\s+to\s+(the\s+)?(customer|client)"),
                R(@"kundechat|kundevendt|kunderettet"),
                R(@"kundehenvendelser|kundekorrespondance"),
                R(@"(brev|breve|mail|mails|e-?mail|e-?mails|besked|beskeder|svar|udkast|kommunikation)[^.]{0,30}til\s+(nye\s+|eksisterende\s+|vores\s+)?kunde"),
                R(@"sendes\s+til\s+kunde")
            })
    };

    private static readonly string[] GdprPersonal =
    {
        "GDPR Art. 6 — a lawful basis must be identified and documented before processing",
        "GDPR Art. 22 — if the output produces a decision with legal or similarly significant effect, safeguards and a route to human intervention are required",
        "GDPR Art. 35 — a DPIA is required before processing begins"
    };

    private const string GdprSpecial =
        "GDPR Art. 9 — processing special categories of personal data is prohibited unless an Art. 9(2) exception applies";

    private static readonly Regex[] PersonalDataMarkers =
    {
        R(@"\bcpr[-\s]?(nummer|nr|number)?\b"),
        R(@"personoplysninger|persondata|personhenf(ø|oe)rbar"),
        R(@"personal (data|information)|personally identifiable"),
        R(@"customer records?|kundeoplysninger|kundedata")
    };

    private static readonly Regex[] SpecialCategoryMarkers =
    {
        R(@"health (data|record|information)|helbredsoplysninger|helbredsdata"),
        R(@"medical (record|history)|sygdom|diagnose"),
        R(@"biometric data|biometriske data"),
        R(@"trade union|fagforening"),
        R(@"religion|religi(ø|oe)s|political opinion|politisk overbevisning"),
        R(@"sexual orientation|seksuel orientering")
    };

    /// <summary>0 / 1 / 3 / 99 for minimal / limited / high / prohibited.</summary>
    public static int RiskPenalty(AiActTier tier) => tier switch
    {
        AiActTier.Minimal => 0,
        AiActTier.Limited => 1,
        AiActTier.High => 3,
        AiActTier.Prohibited => 99,
        _ => 0
    };

    public static int ComputeQuickWinScore(int businessValue, int implementationEffort, AiActTier tier)
        => businessValue * 2 - implementationEffort - RiskPenalty(tier);

    public static AiActTier MaxTier(AiActTier a, AiActTier b) => a >= b ? a : b;

    public static IReadOnlyList<string> GdprFlagsFor(DataSensitivity sensitivity) => sensitivity switch
    {
        DataSensitivity.SpecialCategory => new[] { GdprSpecial }.Concat(GdprPersonal).ToArray(),
        DataSensitivity.Personal => GdprPersonal.ToArray(),
        _ => Array.Empty<string>()
    };

    private static bool Matches(AiActRule rule, string text)
    {
        if (!rule.Patterns.Any(p => p.IsMatch(text))) return false;
        if (rule.ContextPatterns is null) return true;
        return rule.ContextPatterns.Any(p => p.IsMatch(text));
    }

    /// <summary>
    /// Runs the deterministic layer.
    ///
    /// Contract, identical to the TypeScript implementation:
    ///   result.Tier >= modelTier, always. There is no path that lowers a tier.
    /// </summary>
    public static ClassificationResult Classify(
        string text,
        DataSensitivity dataSensitivity,
        AiActTier modelTier = AiActTier.Minimal,
        HumanOversight modelOversight = HumanOversight.HumanInCommand)
    {
        text ??= string.Empty;

        var matched = Rules.Where(r => Matches(r, text)).ToList();

        var ruleTier = matched.Aggregate(AiActTier.Minimal, (acc, r) => MaxTier(acc, r.Tier));
        var tier = MaxTier(modelTier, ruleTier);
        var escalated = ruleTier > modelTier;

        // Only the rules that set the final tier drive the headline date.
        var decisive = matched.Where(r => r.Tier == tier).ToList();
        var headline = decisive.Count > 0 ? decisive : matched;

        var articles = matched.SelectMany(r => r.Articles).Distinct().ToList();

        var first = headline
            .Where(r => !string.IsNullOrEmpty(r.AppliesFrom))
            .OrderBy(r => r.AppliesFrom, StringComparer.Ordinal)
            .FirstOrDefault();

        var oversight = matched.Aggregate(modelOversight, (acc, r) =>
            r.RequiredOversight is { } required && required > acc ? required : acc);

        var (sensitivity, sensitivityEscalated) = DeriveSensitivity(dataSensitivity, text);

        var parts = new List<string>();
        if (escalated)
        {
            parts.Add(
                $"The deterministic rule layer escalated this from {Lower(modelTier)} to {Lower(tier)}. " +
                "A hard rule always wins over the model's proposal, and this layer can only raise a tier, never lower it.");
        }
        foreach (var rule in matched) parts.Add($"{rule.Label}: {rule.Rationale}");
        if (matched.Count == 0)
        {
            parts.Add(
                "No prohibited practice, Annex III high-risk category or Art. 50 transparency trigger was detected in the description. " +
                "The baseline Art. 4 AI literacy duty still applies — it has been in force since 2 February 2025.");
        }
        if (sensitivityEscalated)
        {
            parts.Add(
                $"Data sensitivity was raised to \"{Lower(sensitivity)}\" because the description names data of that kind, " +
                "regardless of the category selected at intake.");
        }

        return new ClassificationResult(
            Tier: tier,
            Articles: articles,
            AppliesFrom: first?.AppliesFrom ?? string.Empty,
            AppliesFromLabel: first?.AppliesFromLabel ?? string.Empty,
            Rationale: string.Join(" ", parts),
            HumanOversight: oversight,
            GdprFlags: GdprFlagsFor(sensitivity),
            DataSensitivity: sensitivity,
            MatchedRuleIds: matched.Select(r => r.Id).ToList(),
            Escalated: escalated,
            EscalatedFrom: escalated ? modelTier : null,
            SensitivityEscalated: sensitivityEscalated);
    }

    private static (DataSensitivity Value, bool Escalated) DeriveSensitivity(
        DataSensitivity declared, string text)
    {
        var value = declared;
        if (SpecialCategoryMarkers.Any(p => p.IsMatch(text)))
        {
            value = (DataSensitivity)Math.Max((int)value, (int)DataSensitivity.SpecialCategory);
        }
        else if (PersonalDataMarkers.Any(p => p.IsMatch(text)))
        {
            value = (DataSensitivity)Math.Max((int)value, (int)DataSensitivity.Personal);
        }
        return (value, value != declared);
    }

    /// <summary>Matches the wire format used by the TypeScript domain model.</summary>
    public static string Lower(AiActTier tier) => tier switch
    {
        AiActTier.Minimal => "minimal",
        AiActTier.Limited => "limited",
        AiActTier.High => "high",
        AiActTier.Prohibited => "prohibited",
        _ => "minimal"
    };

    public static string Lower(HumanOversight oversight) => oversight switch
    {
        HumanOversight.HumanInTheLoop => "human-in-the-loop",
        HumanOversight.HumanOnTheLoop => "human-on-the-loop",
        _ => "human-in-command"
    };

    public static string Lower(DataSensitivity sensitivity) => sensitivity switch
    {
        DataSensitivity.Public => "public",
        DataSensitivity.Internal => "internal",
        DataSensitivity.Confidential => "confidential",
        DataSensitivity.Personal => "personal",
        DataSensitivity.SpecialCategory => "special-category",
        _ => "internal"
    };

    public static AiActTier ParseTier(string? value) => value?.ToLowerInvariant() switch
    {
        "limited" => AiActTier.Limited,
        "high" => AiActTier.High,
        "prohibited" => AiActTier.Prohibited,
        _ => AiActTier.Minimal
    };

    public static DataSensitivity ParseSensitivity(string? value) => value?.ToLowerInvariant() switch
    {
        "public" => DataSensitivity.Public,
        "confidential" => DataSensitivity.Confidential,
        "personal" => DataSensitivity.Personal,
        "special-category" => DataSensitivity.SpecialCategory,
        _ => DataSensitivity.Internal
    };

    public static HumanOversight ParseOversight(string? value) => value?.ToLowerInvariant() switch
    {
        "human-in-the-loop" => HumanOversight.HumanInTheLoop,
        "human-on-the-loop" => HumanOversight.HumanOnTheLoop,
        _ => HumanOversight.HumanInCommand
    };
}
