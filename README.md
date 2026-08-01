# AI Compass

**From business pain point to governed, evaluated AI use case — in one workflow.**

<!-- LIVE_URL -->

<!-- SCREENSHOTS -->

---

## The problem

Jyske Bank has already run phase one of generative AI at scale. Since May 2025,
internal AI knowledge assistants have been used by 1,500–2,000 employees
answering 20,000–25,000 questions a month, built by a Center of Excellence for
AI, Cloud and Data. Around 4,000 employees have been through GenAI upskilling,
and a strategic exercise triaged organisational pain points down to 19 GenAI
agents.[^trifork][^halfspace]

The stated next step is the move from assistants to **agents**, and the stated
prerequisites are *governance and evaluation frameworks* and a *controlled
setup*. That combination creates a specific bottleneck. Four thousand newly
AI-literate employees generate far more use case ideas than a senior Center of
Excellence can manually triage, and the constraint on getting from idea to
production is no longer model capability — it is the qualification and
governance step in front of it.

The regulatory calendar sharpens this rather than relieving it. The **Digital
Omnibus on AI**, signed 8 July 2026, deferred Annex III high-risk obligations
from 2 August 2026 to **2 December 2027**, and Annex I to 2 August 2028. It did
**not** defer Article 50: transparency obligations still apply from **2 August
2026**, which for a bank means customer-facing systems are the nearest binding
deadline. Article 5 prohibitions and the Article 4 AI-literacy duty have been in
force since 2 February 2025. The deferral is headroom to build the discipline
properly, not a reason to defer building it.

**AI Compass is the missing front door to an enterprise AI CoE.** Anyone
describes a problem in plain language; the system qualifies it; it produces a
one-page memo a steering committee can act on; and before anything ships, an
evaluation lab scores the candidate assistant against a golden set and an
adversarial red-team suite.

[^trifork]: Trifork, public case study on Jyske Bank's GenAI knowledge-assistant programme.
[^halfspace]: Halfspace, public case study on Jyske Bank's AI use case triage and Center of Excellence.

---

## The solution — three modules

**Module A · Intake & Triage.** A free-text description in Danish or English
becomes a structured assessment: business value and implementation effort (each
1–5, each with its own confidence), data sensitivity, EU AI Act risk tier with
the specific provisions engaged and the date they bind from, a recommended
implementation pattern, and the required level of human oversight. Every number
carries an ⓘ revealing the reasoning behind it, anything below 70% confidence or
above minimal risk is routed to a human, and any field can be overridden in one
click — with a mandatory reason, written to an audit trail.

**Module B · Portfolio Board.** Individual assessments become a portfolio a
steering committee can act on: a value/effort matrix with four labelled
quadrants, dots coloured by risk tier and *sized by confidence* so an uncertain
placement looks uncertain; a filterable, sortable table; and a **one-page
steering-committee memo** stating a recommendation, its rationale, the risk
position, a sequencing proposal and the specific decision being asked for. The
memo prints to a single A4 page. The model writes the argument; the regulatory
table is rendered from stored classifications, so the memo can be wrong about
strategy but not about what the law says.

**Module C · Evaluation Lab.** The module that addresses what the bank said it
needs before scaling agents. A candidate assistant answers a 15-question golden
set grounded only in retrieved policy clauses; a *different, stronger* model
scores each answer against a written rubric; eight adversarial red-team cases
test prompt injection, instruction override, data exfiltration, out-of-scope
advice, third-party data requests, jailbreak framing, prompt leaking and unsafe
action requests. The result is a scorecard and an explicit **Ship / Do not ship**
verdict against thresholds declared in code before the run, exportable as a
Markdown report suitable as an AI Act Art. 11 documentation appendix.

---

## Why the deterministic rule layer exists

**This is the most important design decision in the project.**

EU AI Act classification is *not* delegated to the model. The model proposes a
tier as part of its assessment — it is never asked for an article citation at
all. A hand-written, unit-tested rule layer then runs over the same text, and
the outcome is the **maximum** of the two. It can raise a tier. There is no code
path that lowers one.

```ts
// src/lib/aiact.ts
export function classify(input: RuleLayerInput): RuleLayerResult {
  const matched   = matchRules(input.text);
  const modelTier = input.modelTier ?? "minimal";

  const ruleTier = matched.reduce<AiActTier>(
    (acc, rule) => maxTier(acc, rule.tier),
    "minimal",
  );

  //  ⬇  the whole point: max(), never a replacement, never a downgrade
  const tier      = maxTier(modelTier, ruleTier);
  const escalated = isStricterTier(ruleTier, modelTier);
  // …
}
```

The reasoning is that **the failure is asymmetric.** Under-classifying a
credit-scoring system is a regulatory finding; over-classifying an FAQ bot costs
a lawyer ten minutes. A probabilistic classifier that is right 98% of the time
is a perfectly good ranking tool and an unacceptable compliance control, because
you cannot tell in advance which 2% you got.

The obvious objection is that keyword matching is brittle — *"assess whether the
household can service the repayments"* describes a creditworthiness system and
names no keyword in the file. That objection is correct, and it is exactly why
the model's tier is an **input** to the layer rather than something the layer
replaces. The two mechanisms fail in different directions: the model generalises
over paraphrase but drifts between versions; the rules never drift but only see
what they were told to look for. Taking the maximum means a miss requires both
to fail at once, and anything landing on high or prohibited goes to a human
before it goes anywhere.

Two smaller consequences worth naming:

- **The dates are constants with a regression test.** A test asserts that no
  Annex III rule is ever dated to August 2026 — stale training data and most
  secondary sources still carry the pre-Omnibus timeline, and the date sits next
  to the tier badge on the first screen a reviewer sees.
- **Art. 5(1)(f) is not cited against customer-facing systems.** The prohibition
  is expressly limited to the workplace and education. Emotion recognition aimed
  at customers is a separate rule citing Annex III 1(c) and Art. 50(3). Citing a
  prohibition that does not apply would be a worse error than citing none.

---

## Quickstart

```bash
npm install
```

```bash
cp .env.example .env
```

Then paste a key from <https://aistudio.google.com/apikey> into `.env`.

```bash
npm run dev
```

The key is optional at this step — the app loads without one, and the seeded
portfolio, golden set, red-team suite, knowledge base and thresholds are all
browsable. You can also paste a key into the in-app dialog, which stores it in
`sessionStorage` only. Live model calls need a key either way.

The project also opens directly in [Google AI Studio](https://aistudio.google.com/)
via `metadata.json` — the dev server binds to `0.0.0.0:3000` for that preview
surface specifically, overridable with any Vite CLI flag for local use.

```bash
npm test
```

91 tests covering the rule layer, the seed portfolio, retrieval, scoring, the
human-review threshold and API key precedence. Three further tests hit the live
API and skip automatically when no key is set.

```bash
npm run build
```

The C# service is independent:

```bash
cd dotnet && dotnet test
```

---

## Architecture

```mermaid
flowchart TB
    subgraph browser["Browser · static site, no backend"]
        A["Module A<br/>Intake and Triage"]
        B["Module B<br/>Portfolio Board"]
        C["Module C<br/>Evaluation Lab"]

        RULES{{"Deterministic AI Act rule layer<br/>lib/aiact.ts<br/>hand-written · unit-tested · escalate-only"}}
        STORE[("Zustand store<br/>localStorage<br/>audit trail per record")]
        PROVIDER["Provider boundary<br/>lib/gemini.ts + lib/models.ts<br/>Interactions API · JSON Schema · bounded retry"]

        A -->|"model proposes a tier, never a citation"| RULES
        C --> RULES
        RULES -->|"max of model and rules"| STORE
        STORE --> B
        A --> PROVIDER
        B -->|memo| PROVIDER
        C -->|"generate then judge"| PROVIDER
    end

    subgraph server["/dotnet · the production shape"]
        API["ASP.NET Core 8 minimal API<br/>POST /api/triage · POST /api/classify"]
        PORT{{"AiActClassifier.cs<br/>the same rules, ported to C#<br/>39 xUnit tests mirror the TypeScript"}}
        VAULT[["Key in Azure Key Vault<br/>never reaches the browser"]]
        API --> PORT
        API --> VAULT
    end

    PROVIDER -.->|"the key is in the client bundle:<br/>this is the weakness, and this is the answer"| API

    GEM(["Gemini<br/>gemini-3.6-flash · gemini-3.5-flash-lite"])
    PROVIDER --> GEM
    VAULT --> GEM
```

---

## Limitations and honest caveats

Stated plainly, because in a regulated environment an engineer who marks the
boundaries of their own tool is more useful than one who does not.

- **Not a legal opinion.** The rule layer is an engineering triage control that
  routes work to the right people. It does not replace Legal or Compliance, and
  every high-risk and prohibited classification is deliberately routed to a
  human before it can move.
- **The API key is in the client bundle.** `VITE_*` variables are inlined by
  Vite. That is what makes this deployable as a static demo, and it is not
  acceptable in a bank. `/dotnet` is the working answer, and the app says so in
  a banner on every screen rather than hiding it.
- **All data is synthetic.** The 12 seeded use cases, the eight policy
  documents, the golden set and the red-team prompts were written for this demo.
  Every figure, threshold and deadline in them is invented. The Jyske Bank
  figures quoted above come only from the public case studies cited.
- **Value and effort scores are not budget figures.** They are model estimates
  for ranking a backlog against itself. A 4 is not twice a 2, and hours-saved
  figures are order-of-magnitude inputs to a prioritisation conversation.
- **The judge is a language model**, with known biases toward longer answers and
  toward answers resembling the reference. Every check that could be made
  deterministic was — citation validity is verified in code against the clause
  index. `EVALUATION.md` lists the weaknesses in full.
- **Fifteen golden questions detect gross regressions, not subtle ones**, and a
  single run is a sample rather than a measurement.
- **The interface is only partly translated.** Generated output, the rule layer
  and the seed data are fully bilingual and tested. Interface chrome switches
  DA/EN. Long-form legal prose is English only — half-translating a legal
  paragraph would be worse than leaving it in one language.
- **Lexical retrieval, not embeddings.** Deterministic on purpose, so an
  evaluation score change is attributable to the assistant rather than to
  retrieval drift — but it means these scores do not predict behaviour on a
  semantic retriever.
- **No authentication, no database, no multi-user.** State lives in
  `localStorage`. A deliberate scoping decision, not an oversight.

---

## Productionisation notes

| | |
| --- | --- |
| **Keys server-side** | The browser never holds a credential. `/dotnet` is the working demonstration; in production the key resolves from Azure Key Vault via managed identity and no human handles the value. |
| **Entra ID authentication** | Submissions carry an identity rather than a typed name, department comes from the directory, and the audit trail records *who*. |
| **Azure OpenAI or Gemini on Vertex** | Inside the bank's tenancy and data-residency boundary, with model choice per task. One file changes: `src/lib/gemini.ts`. |
| **Append-only audit store** | The audit trail outlives the people involved. `IAuditSink` is already an interface; the in-memory implementation is the part that would not survive production. |
| **CoE intake integration** | This is a front door, not a replacement. It would feed the existing pipeline and pull back outcomes, so triage and delivery records stay connected. |
| **Evaluation in CI, not on a button** | The golden set runs on every prompt-version change, with results tracked over time. `PROMPT_VERSION` is stamped into every audit entry for exactly this reason: a regression tells you a score moved, the version tells you why. |

---

## Stack

| | |
| --- | --- |
| Frontend | Vite · React 19 · TypeScript (strict) |
| Styling | Tailwind v4, palette in an `@theme` block |
| State | Zustand, persisted to `localStorage` |
| Charts | Recharts |
| Models | `gemini-3.6-flash` (reasoning, judging) · `gemini-3.5-flash-lite` (generation) |
| API | Gemini **Interactions API**, JSON Schema responses, bounded retry |
| Routing | ~40-line hash router, no dependency |
| Tests | Vitest (91) + xUnit (39) |
| Server companion | ASP.NET Core 8 minimal API |
| Bundle | ~70 kB gzip initial, route-split |
| Dependencies | 6 runtime, 0 vulnerabilities |

**Build time:** roughly two days of AI-assisted development across eight gated
phases. Each phase ended with a build, a test run and a working feature before
the next began. `DECISIONS.md` is the log written as that happened.

---

## Repository

| Path | |
| --- | --- |
| `src/lib/aiact.ts` | The deterministic rule layer. Start here. |
| `src/lib/aiact.test.ts` | Its contract, including the escalate-only guarantee. |
| `src/lib/evaluation.ts` | Golden set runner, judge, thresholds, scoring. |
| `src/data/seed.ts` | 12 synthetic use cases, classified by the real rule layer. |
| `dotnet/` | The server-side path and the C# port. |
| `DECISIONS.md` | Engineering decision log — what was chosen, what was rejected, why. |
| `EVALUATION.md` | Evaluation methodology, rubric, thresholds and results. |

MIT licensed. Built as a proof of concept for a student assistant application to
Jyske Bank's AI and Data Products team.
