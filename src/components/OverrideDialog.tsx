import { useState } from "react";
import { Button } from "./ui/Button";
import { classify, isStricterTier } from "../lib/aiact";
import { useStore, type OverridePatch } from "../store/useStore";
import {
  OVERSIGHT_LABELS,
  PATTERN_LABELS,
  SENSITIVITY_LABELS,
  TIER_LABELS,
  type AiActTier,
  type DataSensitivity,
  type HumanOversight,
  type RecommendedPattern,
  type UseCase,
} from "../types/domain";

const TIERS: AiActTier[] = ["minimal", "limited", "high", "prohibited"];
const SENSITIVITIES: DataSensitivity[] = [
  "public",
  "internal",
  "confidential",
  "personal",
  "special-category",
];
const PATTERNS: RecommendedPattern[] = [
  "retrieval-assistant",
  "draft-generation",
  "classification",
  "extraction",
  "agentic-workflow",
  "not-suitable-for-ai",
];
const OVERSIGHTS: HumanOversight[] = [
  "human-in-the-loop",
  "human-on-the-loop",
  "human-in-command",
];

/**
 * The one-click human override.
 *
 * A reason is mandatory — not as friction for its own sake, but because an
 * override with no reason is indistinguishable from a mistake six months later,
 * and the audit trail is the only artefact that survives the people involved.
 */
export function OverrideDialog({
  useCase,
  onClose,
}: {
  useCase: UseCase;
  onClose: () => void;
}) {
  const applyOverride = useStore((s) => s.applyOverride);

  const [patch, setPatch] = useState<OverridePatch>({});
  const [reason, setReason] = useState("");

  const merged = { ...useCase, ...patch };
  const floor = classify({
    text: [useCase.rawDescription, useCase.titleEn, useCase.titleDa].join("\n"),
    dataSensitivity: merged.dataSensitivity,
  });
  const downgrading = isStricterTier(floor.tier, merged.aiActTier);
  const canSubmit = reason.trim().length >= 8 && Object.keys(patch).length > 0;

  const set = <K extends keyof OverridePatch>(key: K, value: OverridePatch[K]) =>
    setPatch((p) => ({ ...p, [key]: value }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/25 px-4 py-10"
      role="dialog"
      aria-modal="true"
      aria-labelledby="override-title"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-lg border border-line bg-surface">
        <div className="border-b border-line px-5 py-4">
          <h2 id="override-title" className="text-sm font-semibold">
            Override assessment
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
            Change any field the model produced. Each change is written to the
            audit trail with your reason, the previous value and the new one.
          </p>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="grid grid-cols-2 gap-4">
            <NumberField
              label="Business value"
              value={merged.businessValue}
              onChange={(v) => set("businessValue", v)}
            />
            <NumberField
              label="Implementation effort"
              value={merged.implementationEffort}
              onChange={(v) => set("implementationEffort", v)}
            />
          </div>

          <SelectField
            label="EU AI Act tier"
            value={merged.aiActTier}
            options={TIERS}
            labels={TIER_LABELS}
            onChange={(v) => set("aiActTier", v)}
          />

          {downgrading ? (
            <p className="rounded-md border border-risk-high/30 bg-risk-high-tint px-3 py-2.5 text-[11px] leading-relaxed text-ink-muted">
              <strong className="font-medium text-risk-high">
                Below the deterministic floor.
              </strong>{" "}
              The rule layer classifies this as{" "}
              {TIER_LABELS[floor.tier].toLowerCase()} on the basis of{" "}
              {floor.matchedRules.map((r) => r.label.toLowerCase()).join(", ")}.
              You can proceed — the accountable person outranks the classifier —
              but the disagreement will be recorded and shown on the assessment
              from now on.
            </p>
          ) : null}

          <SelectField
            label="Data sensitivity"
            value={merged.dataSensitivity}
            options={SENSITIVITIES}
            labels={SENSITIVITY_LABELS}
            onChange={(v) => set("dataSensitivity", v)}
          />
          <SelectField
            label="Recommended pattern"
            value={merged.recommendedPattern}
            options={PATTERNS}
            labels={PATTERN_LABELS}
            onChange={(v) => set("recommendedPattern", v)}
          />
          <SelectField
            label="Human oversight"
            value={merged.humanOversight}
            options={OVERSIGHTS}
            labels={OVERSIGHT_LABELS}
            onChange={(v) => set("humanOversight", v)}
          />

          <div>
            <label
              htmlFor="override-reason"
              className="label-caps mb-1.5 block"
            >
              Reason (required)
            </label>
            <textarea
              id="override-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Confirmed with Credit that the population is corporate exposures only, so Annex III 5(b) does not attach."
              className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm leading-relaxed placeholder:text-ink-subtle/60"
            />
            <p className="mt-1 text-[11px] text-ink-subtle">
              At least 8 characters. This text is stored on the record.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!canSubmit}
            onClick={() => {
              applyOverride(useCase.id, patch, reason);
              onClose();
            }}
          >
            Save override
          </Button>
        </div>
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  const id = label.replace(/\s+/g, "-").toLowerCase();
  return (
    <div>
      <label htmlFor={id} className="label-caps mb-1.5 block">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm"
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </div>
  );
}

function SelectField<T extends string>({
  label,
  value,
  options,
  labels,
  onChange,
}: {
  label: string;
  value: T;
  options: T[];
  labels: Record<T, string>;
  onChange: (v: T) => void;
}) {
  const id = label.replace(/[^a-z]+/gi, "-").toLowerCase();
  return (
    <div>
      <label htmlFor={id} className="label-caps mb-1.5 block">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {labels[o]}
          </option>
        ))}
      </select>
    </div>
  );
}
