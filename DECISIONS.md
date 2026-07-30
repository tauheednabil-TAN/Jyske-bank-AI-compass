# Engineering decision log

Every entry: what was chosen, what was rejected, and why. Written as the work
happened rather than reconstructed afterwards.

---

## 1. Deterministic rules over pure LLM classification

**Chosen.** EU AI Act tier is decided by a hand-written, unit-tested rule layer
in [`src/lib/aiact.ts`](src/lib/aiact.ts). The model proposes a tier; the rules
run over the same text and take the maximum.

**Rejected.** Asking the model to classify and trusting the answer. Also
rejected: a rules-only classifier with no model involvement.

**Why.** The failure is asymmetric. Under-classifying a credit-scoring system is
a regulatory finding; over-classifying an FAQ bot costs a lawyer ten minutes. A
classifier that is right 98% of the time is a fine ranking tool and an
unacceptable compliance control, because you cannot tell in advance which 2% you
got. Rules are also auditable by a compliance officer who does not read
TypeScript, and they do not change when the model version does.

The counter-argument — keyword matching is brittle, "assess whether the household
can service the repayments" names no keyword — is correct, and is the reason the
model's tier is an *input* rather than something the rules replace. The two
mechanisms fail in different directions: the model generalises over paraphrase
but drifts between versions; the rules never drift but only see what they were
told to look for. Taking the maximum means a miss requires both to fail at once.

---

## 2. The escalate-only constraint

**Chosen.** `classify()` guarantees `result.tier >= input.modelTier`. There is no
code path that lowers a tier, and a test asserts it for every rule.

**Rejected.** Letting the rule layer "correct" the model in both directions.

**Why.** A bidirectional override has no safe default when the two disagree, and
it creates an obvious attack: phrase the description so the model returns
`minimal` and the rules obligingly agree. One-directional means the worst case of
a disagreement is a use case that gets more human scrutiny than it needed.

The same ratchet applies to human oversight (`human-in-command` →
`human-on-the-loop` → `human-in-the-loop`) and to data sensitivity: a description
naming CPR numbers is handling personal data whatever the intake dropdown says.

---

## 3. Splitting emotion inference into two rules

**Chosen.** Two rules where the specification called for one:
`emotion-inference-workplace` (prohibited, Art. 5(1)(f)) and
`emotion-inference-customers` (high risk, Annex III 1(c) with the Art. 50(3)
information duty).

**Rejected.** A single rule citing Art. 5(1)(f) for both, as originally specified.

**Why.** Art. 5(1)(f) is expressly limited to the workplace and education
institutions. Citing it against a customer-facing system would be a wrong legal
citation, and in a bank a wrong citation is worse than none — it is the kind of
error that makes a reviewer distrust everything else on the page. Customer-facing
emotion recognition is genuinely covered: Annex III 1(c) makes it high-risk from
2 December 2027, and Art. 50(3) requires informing the people exposed to it from
2 August 2026. Both rules still escalate; only the citation differs.

---

## 4. Regulatory dates as constants, not prose

**Chosen.** `REGULATORY_DATES` in `aiact.ts`, with a test asserting no Annex III
rule is ever dated to August 2026.

**Why.** The Digital Omnibus on AI (signed 8 July 2026) deferred Annex III
high-risk obligations from 2 August 2026 to 2 December 2027, and Annex I to
2 August 2028, while leaving Art. 50 transparency on 2 August 2026 unchanged.
Almost every model and most secondary sources still carry the old timeline. A
constant plus a regression test is a cheap guard against re-introducing a stale
date during a later edit — and the date sits next to the tier badge in the UI, so
being wrong would be visible on the first screen a reviewer sees.

---

## 5. No routing library

**Chosen.** A ~40-line hash router (`src/lib/router.ts`) using
`useSyncExternalStore`.

**Rejected.** `react-router-dom`, which was installed and then removed.

**Why.** Four static routes. The dependency also carried an open high-severity
advisory at install time, and hash routing means the built bundle works from any
static host and inside an iframe preview without server rewrite rules. `npm
audit` reports zero vulnerabilities.

---

## 6. Tailwind v4 with CSS-first tokens

**Chosen.** Tailwind v4 via `@tailwindcss/vite`, with the palette declared in an
`@theme` block in `src/index.css`.

**Rejected.** Tailwind v3 with a `tailwind.config.js`.

**Why.** v4 moved theme configuration into CSS; `@theme` *is* the config file in
this version, and it generates the same `bg-navy` / `text-risk-high` utility
families. Fewer moving parts than the v3 PostCSS pipeline (no `postcss.config`,
no autoprefixer), which matters for the "fresh clone, zero manual fixes"
requirement. Noted here because the palette is not where a reader would look for
it by default.

---

## 7. The seed portfolio runs through the real rule layer

**Chosen.** `src/data/seed.ts` stores the *submission* for each of the 12 demo
use cases — description, scores, confidences, the tier the model proposed — and
derives tier, citations, applies-from date, GDPR flags, oversight level and
quick-win score by calling `classify()` at module load.

**Rejected.** Writing the finished `UseCase` objects out by hand.

**Why.** Hardcoding would have been shorter and would have made the board a
*picture* of the rule layer instead of a *result* of it. Two of the seeded
records propose a tier the rules then overrule (credit memo: limited → high; CV
screening: minimal → high), so the escalation banner on the board is the real
mechanism firing on real input. It also means the seed cannot silently drift
away from the rules — `seed.test.ts` asserts the escalations, and they only hold
if the derivation is live.

---

## 8. The memo's regulatory section is not model-written

**Chosen.** The model writes the recommendation, rationale, risk *narrative*,
sequencing and the decisions requested. The compliance table — tier, provisions,
dates — is rendered in TSX from the stored classification. The system
instruction forbids the model from writing any article number or date at all.

**Rejected.** Letting the model write the whole memo, including citations.

**Why.** The memo is the artefact most likely to be forwarded, quoted and acted
on, which makes it the worst possible place for a plausible-sounding wrong
article number. Splitting it this way means the memo can be wrong about strategy
— a matter of judgement the committee is there to exercise — but cannot be wrong
about what the law says.

---

## 9. Measuring the chart container instead of `ResponsiveContainer`

**Chosen.** `src/lib/useElementWidth.ts` measures with `useLayoutEffect` +
`ResizeObserver` + a window-resize fallback, and passes explicit pixel
dimensions to Recharts.

**Rejected.** Recharts' `ResponsiveContainer`, which was tried first.

**Why.** It measured 0 and never recovered in a container that was laid out but
not yet painted — the chart silently rendered nothing while the surrounding card
looked fine. That is the failure mode for a chart mounted in a hidden panel, an
uncomposited iframe, or a route that renders before it is shown. An empty
portfolio matrix on the page whose entire job is showing the portfolio is not a
risk worth carrying to save fifteen lines.

---

## 10. Self-hosted Inter rather than a font CDN

**Chosen.** `@fontsource-variable/inter`, bundled.

**Why.** No third-party network dependency at runtime, so the app renders
identically offline, behind a corporate proxy, and inside the AI Studio preview.
Subsets carry `unicode-range`, so a Danish or English visitor downloads only the
~48 kB Latin file regardless of what is bundled.

---

## 11. Client-side app with a server-side companion

**Chosen.** The main application runs entirely in the browser. A separate
ASP.NET Core 8 minimal API in `/dotnet` mirrors the triage endpoint server-side.

**Rejected.** A browser-only demo with the weakness left unmentioned. Also
rejected: making the .NET service the only path, which would have made the
project undemonstrable without a deployment.

**Why.** Client-side is what makes this a *demo*: static hosting, no
infrastructure, runs in AI Studio, a reviewer sees it in one click. The cost is
real — `VITE_GEMINI_API_KEY` is inlined into the bundle, so the key is in the
client. That is not acceptable in a bank and pretending otherwise would be the
single worst signal this project could send.

So the weakness is stated in a banner on every screen, and the server-side path
exists next to it as working code. The PoC's main weakness becomes the evidence
that the production architecture is understood. A runtime-pasted key goes to
`sessionStorage` only — never `localStorage`, which is where the Zustand store
persists, and never the repository.

---

## 12. LLM-as-judge — used, and not trusted alone

**Chosen.** Candidate answers are scored by a model against a written rubric
(groundedness, completeness, hallucination, refusal correctness, tone, citation
accuracy). Alongside it, **every check that can be deterministic is**: citations
are extracted with a regex and verified against the clause index, so "cited a
clause that does not exist" is a fact rather than an opinion.

**Rejected.** Human-only evaluation, which does not scale to a CI gate and is not
reproducible between reviewers. Also rejected: string or embedding similarity to
the reference answer, which cannot distinguish a correct refusal from a failure
to answer — and refusals are a fifth of this golden set.

**Known weaknesses, stated because a judge whose failure modes are undocumented
is not a measurement instrument:**

- **Length and verbosity bias.** Judges reward longer, more confident answers.
  The rubric says explicitly not to reward length, which mitigates rather than
  removes it.
- **Self-preference.** Models score their own family's output higher. Mitigated
  by using a different model as judge — see decision 13.
- **Reference leakage.** The judge sees the reference answer and can reward
  surface similarity rather than correctness. Kept because the alternative,
  judging without a reference, is worse.
- **Position and anchoring effects** on the ordering of rubric criteria.
- **Single-run variance.** One run is a sample. A production gate would run n
  times and look at the spread; `EVALUATION.md` says so.

The honest summary: this is good enough to catch regressions and gross failures,
which is what a pre-deployment gate is for. It is not good enough to certify an
assistant, and nothing in the UI claims it is.

---

## 13. `gemini-3.6-flash` judges, `gemini-3.5-flash-lite` generates

**Chosen.** Two models, split by task, both defined in `src/lib/models.ts`.
Candidate answers and bulk evaluation passes use `MODEL_FAST` with
`thinking_level: "minimal"`. Triage, memo writing and judging use
`MODEL_REASONING` with `thinking_level: "medium"`.

**Rejected.** One model everywhere.

**Why, in three parts.**

*The judge must not be the candidate.* A model grading its own output is a
reliable way to produce a flattering number. Different models on the two sides
means the score is at least an outside view.

*The judge should be the stronger of the two.* Scoring is the harder task —
holding a rubric, a reference answer and the source clauses simultaneously and
finding the specific unsupported span is more demanding than writing a grounded
two-sentence answer. Spending the reasoning budget on judgement rather than on
generation is the right allocation.

*Cost and latency follow volume.* A full run is 46 model calls, 30 of which are
generation. Generation is the high-volume, low-difficulty half; that is exactly
the shape `flash-lite` is for. Triage, by contrast, is one call a user waits on
and the input to everything downstream — worth the better model.

Determinism, incidentally, is written into `system_instruction` as explicit
rules rather than requested with `temperature`, which the Interactions API no
longer accepts.

---

## 14. Duplicating the rule layer in C# rather than sharing it

**Chosen.** `AiActClassifier.cs` is a hand-written port of `aiact.ts`.
`AiActClassifierTests.cs` mirrors `aiact.test.ts` case for case — 39 xUnit tests
against 77 Vitest tests.

**Rejected.** Compiling the TypeScript to WASM, shelling out to Node from the
service, or extracting the rules into a shared JSON file both sides interpret.

**Why.** Duplication is normally a defect; here it is the argument. If the
classification only existed in the browser bundle it would be a property of one
front end — a mobile client, a Teams bot or a batch import would each grow their
own and they would drift. Reimplementing it in a different language, on a
different runtime, against a different transport demonstrates the control is a
property of the *system*, and the mirrored tests make "both implementations
agree" runnable rather than asserted.

The shared-JSON option was the closest call. It removes the drift risk, but it
also turns readable, commented, individually-testable rules into a data file
nobody reviews — and legibility to a compliance officer who does not write
TypeScript was the reason for hand-writing the rules in the first place.

---

## 15. `/api/classify` — an endpoint the specification did not ask for

**Chosen.** A second endpoint that runs the rule layer with no model call.

**Why.** It lets a compliance reviewer exercise the classification directly, and
it makes the escalate-only contract testable end to end without spending a
token. One `curl` shows the Danish input matching, the escalation from `minimal`
to `high`, the Annex III date winning as the headline while the Art. 50 citation
is still listed. This is the smallest addition in the project and probably the
highest ratio of demonstrated-to-written.

---

## 16. Code splitting by route

**Chosen.** Intake is bundled eagerly; Portfolio, Evaluation and About are
`React.lazy` imports.

**Why.** Recharts is larger than the rest of the application put together, and
it is only needed on two routes. Splitting took the initial payload from
**287 kB gzip to ~70 kB**, with the heavy chunks fetched while the reviewer reads
the intake form. The definition of done says the app loads in under three
seconds on a cold visit; shipping a charting library to a route with no charts
would have been the obvious way to miss that.

---

## 17. Interface translation is scoped, and the scope is stated

**Chosen.** `src/lib/i18n.ts` covers the application chrome — navigation, page
headers, form labels, actions, status and summary labels — with a DA/EN switch
in the sidebar. Long-form explanatory prose (the About page, the rule-layer
rationales, the judge's written reasoning) is English only.

**Rejected.** Translating every string, and equally, shipping no toggle at all.

**Why.** Three things that actually matter in a Danish bank are fully bilingual
and tested: **generated output** (per use case, model-produced), **the
deterministic rule layer** (Danish and English keywords, with tests for Danish
word order such as `velkomstbrev til nye kunder`), and **the seed data**. Those
are where Danish capability is load-bearing.

Legal rationale text is different. Translating "Annex III 5(b) classifies AI
systems intended to evaluate the creditworthiness of natural persons…" is not a
dictionary problem, and a half-translated legal paragraph is worse than an
English one. So the boundary is drawn deliberately and stated on the About page
rather than left for a Danish reader to discover.

The Danish that is there uses the loanwords Danish banking actually uses —
compliance, onboarding, score — rather than forced literal translations that
read as machine output.

---

## 18. What was cut

Recorded because scoping a PoC tightly is itself part of the exercise, and the
job description asks for prototypes that test ideas *quickly and in a structured
way*.

Cut: authentication, a database, multi-user support, real-time collaboration,
semantic retrieval with embeddings, a vector store, comment threads on use
cases, email notification of steering-committee outcomes, and an admin UI for
editing the rule layer.

Each of those would have been more code and less signal. A tight, finished,
three-module tool demonstrates more judgement than a sprawling half-built
platform — and choosing the former is the point.

---
