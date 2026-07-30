import { PageHeader } from "../../components/AppShell";
import { Badge } from "../../components/ui/Badge";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { REGULATORY_CALENDAR } from "../../lib/aiact";
import { useT } from "../../lib/i18n";
import { MODEL_FAST, MODEL_REASONING, PROMPT_VERSION } from "../../lib/models";

export function AboutPage() {
  const t = useT();

  return (
    <>
      <PageHeader title={t("about.title")} lede={t("about.lede")} />

      <div className="mx-auto max-w-4xl space-y-6 px-8 py-6">
        {/* ---------------------------- Problem ---------------------------- */}
        <Card>
          <CardHeader title="The problem this addresses" />
          <CardBody className="space-y-3 text-sm leading-relaxed text-ink-muted">
            <p>
              Jyske Bank has already run phase one of generative AI at scale.
              Since May 2025 internal AI knowledge assistants have been used by
              1,500–2,000 employees answering 20,000–25,000 questions a month,
              built by a Center of Excellence for AI, Cloud and Data. Around
              4,000 employees have been through GenAI upskilling, and a
              strategic exercise triaged organisational pain points down to 19
              GenAI agents.
            </p>
            <p>
              The stated next step is the move from assistants to agents, and
              the stated prerequisites are governance and evaluation frameworks
              and a controlled setup. That combination creates a specific
              bottleneck:{" "}
              <strong className="font-medium text-ink">
                four thousand newly AI-literate employees generate far more use
                case ideas than a senior CoE can manually triage
              </strong>
              , and the constraint on getting from idea to production is not
              model capability but the qualification and governance step in
              front of it.
            </p>
            <p>
              AI Compass is the missing front door to that CoE. Anyone describes
              a problem in plain language; the system qualifies it for value,
              effort, data sensitivity and EU AI Act risk tier; it produces a
              one-page memo a steering committee can act on; and before anything
              ships, an evaluation lab scores the candidate assistant against a
              golden set and an adversarial red-team suite.
            </p>
          </CardBody>
        </Card>

        {/* -------------------------- Architecture ------------------------- */}
        <Card>
          <CardHeader
            title="Architecture"
            caption="Three modules, one deterministic control point, one provider boundary."
          />
          <CardBody>
            <ArchitectureDiagram />
          </CardBody>
        </Card>

        {/* ------------------------ Design principle ----------------------- */}
        <Card>
          <CardHeader title="The design principle: the app distrusts its own AI" />
          <CardBody className="space-y-3 text-sm leading-relaxed text-ink-muted">
            <p>
              Every model-generated judgement in this application carries a
              confidence score, an expandable reasoning trace, a "requires human
              review" flag below 70% confidence, and a one-click override that
              is logged with a reason and the before/after values. No model
              verdict is ever presented as unqualified fact.
            </p>
            <p>
              The sharpest expression of that is the{" "}
              <strong className="font-medium text-ink">
                deterministic AI Act rule layer
              </strong>
              . Regulatory classification is not delegated to the model. The
              model proposes a tier; a hand-written, unit-tested rule layer runs
              over the same text and takes the maximum. It can raise a tier and
              has no code path that lowers one. The model is never asked for an
              article citation at all — those come from the rule layer, which
              cannot invent an annex that does not exist.
            </p>
            <p>
              The reasoning is that the failure is asymmetric. Under-classifying
              a credit-scoring system is a regulatory finding; over-classifying
              an FAQ bot costs a lawyer ten minutes. A classifier that is right
              98% of the time is a fine ranking tool and an unacceptable
              compliance control, because you cannot tell in advance which 2%
              you got.
            </p>
          </CardBody>
        </Card>

        {/* -------------------------- Calendar ----------------------------- */}
        <Card>
          <CardHeader
            title="Regulatory calendar"
            caption="Current as of the Digital Omnibus on AI, signed 8 July 2026. Stored as constants with a regression test, because most sources still carry the old timeline."
          />
          <CardBody>
            <ol className="space-y-3">
              {REGULATORY_CALENDAR.map((entry) => (
                <li key={entry.date} className="flex gap-4">
                  <div className="w-32 shrink-0">
                    <p className="text-xs font-semibold text-ink">
                      {entry.label}
                    </p>
                    <Badge
                      tone={entry.status === "in-force" ? "high" : "neutral"}
                      className="mt-1"
                    >
                      {entry.status === "in-force" ? "In force" : "Upcoming"}
                    </Badge>
                  </div>
                  <div className="min-w-0 flex-1 border-l border-line pl-4">
                    <p className="text-xs font-medium text-ink">{entry.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      {entry.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </CardBody>
        </Card>

        {/* ------------------------ What this is not ----------------------- */}
        <Card className="border-risk-limited/30">
          <CardHeader
            title="What this is not"
            caption="Stated plainly, because in a regulated environment an engineer who marks the boundaries of their own tool is more useful than one who does not."
          />
          <CardBody>
            <ul className="space-y-3">
              {[
                [
                  "Not a legal opinion.",
                  "The rule layer is an engineering triage control that routes work to the right people. It does not replace Legal or Compliance, and every high-risk and prohibited classification is deliberately routed to a human before it can move.",
                ],
                [
                  "Not running on the bank's own estate.",
                  `This runs on Gemini (${MODEL_REASONING} and ${MODEL_FAST}) because it had to be buildable and demonstrable outside a bank. The provider is isolated in a single file, src/lib/gemini.ts — swapping to Azure OpenAI or Gemini on Vertex behind the bank's own tenancy is a change to that file and to src/lib/models.ts, and to nothing else.`,
                ],
                [
                  "Value and effort scores are not budget figures.",
                  "They are model estimates produced to rank a backlog against itself. A 4 is not twice a 2, and the hours-saved figures are order-of-magnitude inputs to a prioritisation conversation, not a business case.",
                ],
                [
                  "All data is synthetic.",
                  "The 12 seeded use cases, the eight policy documents, the golden set and the red-team prompts were written for this demo. Every figure, threshold and deadline in them is invented. No bank data was used, and none of the Jyske Bank figures quoted above come from anywhere but public case studies.",
                ],
                [
                  "The evaluation measures one run of a small set.",
                  "Fifteen golden questions detect gross regressions, not subtle ones, and a single run is a sample. A production gate would use hundreds of questions grown from real logged traffic, and would run n times to look at variance rather than at one number.",
                ],
                [
                  "The judge is a language model.",
                  "LLM-as-judge has known biases toward longer answers and toward answers resembling the reference. The rubric pushes against both, and every check that could be made deterministic was — citation validity is verified in code against the clause index, not asked of a model.",
                ],
                [
                  "The interface is only partly translated.",
                  "Generated output is fully bilingual and the rule layer matches Danish and English equally, both of which are tested. The interface chrome switches between DA and EN; long-form explanatory prose, including this page and the legal rationales, is English only. Half-translating a legal paragraph would be worse than leaving it in one language.",
                ],
                [
                  "No authentication, no database, no multi-user.",
                  "State lives in localStorage. That is a deliberate scoping decision for a proof of concept, not an oversight — the point was to test one workflow end to end, quickly and in a structured way.",
                ],
              ].map(([title, body]) => (
                <li key={title} className="flex gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-risk-limited" />
                  <p className="text-sm leading-relaxed text-ink-muted">
                    <strong className="font-medium text-ink">{title}</strong>{" "}
                    {body}
                  </p>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>

        {/* ------------------------ Productionisation ---------------------- */}
        <Card>
          <CardHeader
            title="How this would productionise in a bank"
            caption="What would change between this proof of concept and something that could carry real traffic."
          />
          <CardBody>
            <div className="grid grid-cols-2 gap-x-6 gap-y-4">
              {[
                [
                  "Keys move server-side",
                  "The browser never holds a key. /dotnet in this repository is the working demonstration: an ASP.NET Core minimal API that calls the model server-side, with the key in Azure Key Vault behind an authenticated service.",
                ],
                [
                  "Entra ID authentication",
                  "Submissions carry an identity rather than a free-text name, department comes from the directory, and the audit trail records who rather than what somebody typed.",
                ],
                [
                  "Azure OpenAI or Gemini on Vertex",
                  "Inside the bank's own tenancy and data-residency boundary, with the model choice per task rather than per application. One file changes.",
                ],
                [
                  "Append-only audit store",
                  "The audit trail is the artefact that outlives the people involved. In production it belongs in an append-only store with retention, not in a browser's localStorage.",
                ],
                [
                  "Integration with the existing CoE intake",
                  "This is a front door, not a replacement. It would feed the CoE's existing pipeline and pull back the outcome, so the triage record and the delivery record stay connected.",
                ],
                [
                  "Evaluation in CI, not on a button",
                  "The golden set runs on every prompt-version change, with results tracked over time. The prompt version stamped into every audit entry exists for exactly this — an eval regression tells you a score moved, and the version tells you why.",
                ],
              ].map(([title, body]) => (
                <div key={title}>
                  <h3 className="text-xs font-semibold text-ink">{title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {body}
                  </p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        {/* ---------------------------- Stack ------------------------------ */}
        <Card>
          <CardHeader title="Stack and build" />
          <CardBody>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
              {[
                ["Frontend", "Vite · React 19 · TypeScript strict"],
                ["Styling", "Tailwind v4, palette in an @theme block"],
                ["State", "Zustand, persisted to localStorage"],
                ["Charts", "Recharts"],
                ["Models", `${MODEL_REASONING} · ${MODEL_FAST}`],
                ["API", "Gemini Interactions API, JSON Schema responses"],
                ["Prompt version", PROMPT_VERSION],
                ["Server companion", "ASP.NET Core 8 minimal API (/dotnet)"],
                ["Tests", "Vitest — rule layer, seed, retrieval, scoring"],
                ["Routing", "~40-line hash router, no dependency"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-line pb-2">
                  <dt className="text-ink-subtle">{k}</dt>
                  <dd className="text-right font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-[11px] leading-relaxed text-ink-subtle">
              Built as a proof of concept for a student assistant application to
              Jyske Bank's AI and Data Products team. The Jyske Bank figures
              cited on this page come from public case studies by Trifork and
              Halfspace; nothing here is based on internal information.
            </p>
          </CardBody>
        </Card>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */

/** Inline SVG — no image files, so it stays readable in diffs and in print. */
function ArchitectureDiagram() {
  const box = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    stroke: string,
  ) => (
    <rect x={x} y={y} width={w} height={h} rx={6} fill={fill} stroke={stroke} strokeWidth={1} />
  );

  return (
    <svg
      viewBox="0 0 880 360"
      className="w-full"
      role="img"
      aria-label="Architecture: a browser client with three modules, a deterministic AI Act rule layer that sits between the model and the store, a single provider boundary file, and a separate server-side ASP.NET Core path where the API key never reaches the browser."
    >
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#79716B" />
        </marker>
      </defs>

      {/* Client boundary */}
      {box(8, 8, 560, 344, "#FFFFFF", "#E7E5E4")}
      <text x={24} y={30} fontSize={11} fontWeight={600} fill="#1E3A5F">
        Browser (static site — no backend)
      </text>

      {/* Modules */}
      {box(24, 46, 168, 58, "#EEF2F7", "#1E3A5F33")}
      <text x={36} y={68} fontSize={11} fontWeight={600} fill="#1C1917">A · Intake &amp; Triage</text>
      <text x={36} y={86} fontSize={10} fill="#57534E">Problem → assessment</text>

      {box(200, 46, 168, 58, "#EEF2F7", "#1E3A5F33")}
      <text x={212} y={68} fontSize={11} fontWeight={600} fill="#1C1917">B · Portfolio Board</text>
      <text x={212} y={86} fontSize={10} fill="#57534E">Matrix, memo, print</text>

      {box(376, 46, 168, 58, "#EEF2F7", "#1E3A5F33")}
      <text x={388} y={68} fontSize={11} fontWeight={600} fill="#1C1917">C · Evaluation Lab</text>
      <text x={388} y={86} fontSize={10} fill="#57534E">Golden set + red team</text>

      {/* Rule layer — the control point */}
      {box(24, 132, 344, 66, "#EDFAF7", "#0F766E55")}
      <text x={36} y={154} fontSize={11} fontWeight={600} fill="#0C5F58">
        Deterministic AI Act rule layer · lib/aiact.ts
      </text>
      <text x={36} y={172} fontSize={10} fill="#57534E">
        Hand-written, unit-tested, escalate-only.
      </text>
      <text x={36} y={188} fontSize={10} fill="#57534E">
        Raises the model&apos;s tier; never lowers it.
      </text>

      {/* Store */}
      {box(376, 132, 168, 66, "#FAF9F8", "#D6D3D1")}
      <text x={388} y={154} fontSize={11} fontWeight={600} fill="#1C1917">Zustand store</text>
      <text x={388} y={172} fontSize={10} fill="#57534E">localStorage</text>
      <text x={388} y={188} fontSize={10} fill="#57534E">Audit trail per record</text>

      {/* Provider boundary */}
      {box(24, 226, 520, 62, "#FDF8E7", "#CA8A0455")}
      <text x={36} y={248} fontSize={11} fontWeight={600} fill="#1C1917">
        Provider boundary · lib/gemini.ts + lib/models.ts
      </text>
      <text x={36} y={266} fontSize={10} fill="#57534E">
        The only files that know which vendor this is. Interactions API, JSON Schema, bounded retry.
      </text>
      <text x={36} y={281} fontSize={10} fill="#57534E">
        Key from sessionStorage or .env — never localStorage, never committed.
      </text>

      {/* Warning strip */}
      {box(24, 302, 520, 34, "#FDF0F0", "#DC262633")}
      <text x={36} y={323} fontSize={10} fill="#57534E">
        Weakness, stated plainly: in this demo the key reaches the browser. That is why the path on the right exists.
      </text>

      {/* Arrows within client */}
      <path d="M 108 104 L 108 132" stroke="#79716B" strokeWidth={1} markerEnd="url(#arrow)" />
      <path d="M 284 104 L 284 132" stroke="#79716B" strokeWidth={1} markerEnd="url(#arrow)" />
      <path d="M 368 165 L 376 165" stroke="#79716B" strokeWidth={1} markerEnd="url(#arrow)" />
      <path d="M 460 104 L 460 132" stroke="#79716B" strokeWidth={1} markerEnd="url(#arrow)" />
      <path d="M 284 198 L 284 226" stroke="#79716B" strokeWidth={1} markerEnd="url(#arrow)" />

      {/* Server-side path */}
      {box(600, 8, 272, 344, "#FFFFFF", "#E7E5E4")}
      <text x={616} y={30} fontSize={11} fontWeight={600} fill="#1E3A5F">
        /dotnet — the production shape
      </text>

      {box(616, 46, 240, 58, "#EEF2F7", "#1E3A5F33")}
      <text x={628} y={68} fontSize={11} fontWeight={600} fill="#1C1917">ASP.NET Core 8 minimal API</text>
      <text x={628} y={86} fontSize={10} fill="#57534E">POST /api/triage · GET /api/health</text>

      {box(616, 122, 240, 76, "#EDFAF7", "#0F766E55")}
      <text x={628} y={144} fontSize={11} fontWeight={600} fill="#0C5F58">AiActClassifier.cs</text>
      <text x={628} y={162} fontSize={10} fill="#57534E">The same rules, ported to C#.</text>
      <text x={628} y={178} fontSize={10} fill="#57534E">xUnit tests mirror the TypeScript</text>
      <text x={628} y={192} fontSize={10} fill="#57534E">ones, proving both agree.</text>

      {box(616, 216, 240, 58, "#FAF9F8", "#D6D3D1")}
      <text x={628} y={238} fontSize={11} fontWeight={600} fill="#1C1917">Key in Azure Key Vault</text>
      <text x={628} y={256} fontSize={10} fill="#57534E">Never reaches the browser</text>

      {box(616, 292, 240, 44, "#FAF9F8", "#D6D3D1")}
      <text x={628} y={312} fontSize={10} fill="#57534E">ILogger · correlation ids</text>
      <text x={628} y={327} fontSize={10} fill="#57534E">IAuditSink → append-only store</text>

      <path d="M 736 104 L 736 122" stroke="#79716B" strokeWidth={1} markerEnd="url(#arrow)" />
      <path d="M 736 198 L 736 216" stroke="#79716B" strokeWidth={1} markerEnd="url(#arrow)" />
    </svg>
  );
}
