# AiCompass.Api — the server-side path

An ASP.NET Core 8 minimal API that mirrors the triage endpoint server-side.

**Roughly 700 lines including tests. It is a credential, not a product** — but it
builds, it runs, and `dotnet test` passes, because a reviewer at a C# shop may
well try.

```bash
dotnet build
dotnet test          # 39 tests
dotnet run --project AiCompass.Api --urls http://localhost:5266
```

---

## Why this exists

The React application calls Gemini directly from the browser. That is what makes
it deployable as a static site and demonstrable inside AI Studio, and it is also
its one real architectural weakness: **the API key is in the client bundle.**

In a bank, that key belongs in Azure Key Vault behind an authenticated service.
This project is the working demonstration of that path. The browser never holds
a credential; it posts a description to an endpoint, and the endpoint holds the
key, calls the model, applies the rule layer and returns the assessment.

Rather than hide the weakness in the demo, the application states it in a banner
on every screen and points here.

## Why the rule layer is duplicated on purpose

`AiActClassifier.cs` is a deliberate reimplementation of `src/lib/aiact.ts` —
same rules, same citations, same dates, same escalate-only constraint.

Duplication is normally a defect. Here it is the argument. If the EU AI Act
classification only existed in the browser bundle, it would be a property of one
front end: a mobile client, a Teams bot or a batch import would each need their
own, and they would drift. Reimplementing it in a different language, on a
different runtime, against a different model transport shows the control is a
property of the *system* — and `AiActClassifierTests.cs` mirrors the TypeScript
test file case for case, so "both implementations agree" is something you can
run rather than something you have to believe.

The contract both sides hold:

```csharp
// There is no code path that lowers a tier.
result.Tier >= modelTier;     // always
```

## Endpoints

| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/api/health` | Service status, prompt version, model ids, whether a key is configured, rule count. |
| `POST` | `/api/triage` | `{ description, department, language }` → full assessment. Calls Gemini server-side, then applies the rule layer. |
| `POST` | `/api/classify` | `{ text, dataSensitivity, modelTier }` → classification only. **No model call.** |

`/api/classify` is not in the original specification and was added deliberately.
It lets a compliance reviewer exercise the rule layer directly, and it makes the
escalate-only contract testable end to end without spending a token:

```bash
curl -s localhost:5266/api/classify -H 'content-type: application/json' \
  -d '{"text":"Vi vil automatisere kreditvurdering af privatkunder og sende svaret som brev til kunden.","dataSensitivity":"internal","modelTier":"minimal"}'
```

```
tier=high  escalated=true  from=minimal  appliesFrom=2027-12-02
articles=Annex III 5(b), Art. 14, Art. 26, Art. 50
oversight=human-in-the-loop  rules=credit-scoring, art50-customer-facing
```

Note what that output demonstrates: the model was told `minimal`, the rules
overruled it to `high`, the Danish text matched, both a high-risk and a
transparency duty were picked up, and the *headline* date is the Annex III one
while the Art. 50 citation is still listed. Identical to the TypeScript layer.

## Configuration

The key is read in this order, last wins:

1. `Gemini:ApiKey` in configuration (user-secrets for local development)
2. the `GEMINI_API_KEY` environment variable

```bash
dotnet user-secrets init --project AiCompass.Api
dotnet user-secrets set "Gemini:ApiKey" "..." --project AiCompass.Api
```

In production neither applies: `AddAzureKeyVault` resolves it, the app has a
managed identity, and no human ever handles the value. `/api/health` reports
`modelConfigured` so a deployment check can assert the key resolved without
logging it.

## Operational shape

- **Correlation ids.** Every request carries one — taken from `x-correlation-id`
  if supplied, generated otherwise — echoed in the response, attached to every
  log line via a logging scope, and stamped on every audit entry. Without it, a
  failed triage in production is an unattributable line in a log file.
- **`IAuditSink`.** An interface, with an in-memory implementation. That
  implementation is the one thing here that would definitely not survive contact
  with production: the audit trail is the artefact that outlives the people
  involved, and a record you can quietly edit is not an audit trail. In a bank
  it is an append-only store with retention.
- **Structured logging** throughout, with an explicit `LogWarning` whenever the
  rule layer escalates. An escalation is a signal worth alerting on — it means
  the model and the rules disagreed about a regulatory classification.
- **Errors** return a typed `ProblemResponse` carrying the correlation id, and
  upstream model failures map to `502` rather than leaking as `500`.

## What is deliberately not here

No authentication, no database, no rate limiting, no OpenAPI document, no
containerisation. Those belong in a real service and would be noise in a
credential. The scope here is exactly: *prove the classification logic is
provider- and language-independent, and prove the key can live server-side.*
