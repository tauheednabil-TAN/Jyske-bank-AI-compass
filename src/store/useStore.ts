import { create } from "zustand";
import { persist } from "zustand/middleware";
import { computeQuickWinScore, gdprFlagsFor } from "../lib/aiact";
import type {
  AuditEntry,
  OverridableField,
  UseCase,
} from "../types/domain";

export type UiLanguage = "en" | "da";

/** The fields a human may change, and the label used in the audit trail. */
export const OVERRIDE_LABELS: Record<OverridableField, string> = {
  businessValue: "Business value",
  implementationEffort: "Implementation effort",
  dataSensitivity: "Data sensitivity",
  aiActTier: "AI Act tier",
  recommendedPattern: "Recommended pattern",
  humanOversight: "Human oversight",
};

export type OverridePatch = Partial<Pick<UseCase, OverridableField>>;

interface AppState {
  /** Language of the chrome. Generated output language is per use case. */
  uiLanguage: UiLanguage;
  setUiLanguage: (l: UiLanguage) => void;

  useCases: UseCase[];
  /** Ids selected for the steering-committee memo. */
  memoSelection: string[];

  addUseCase: (uc: UseCase) => void;
  applyOverride: (id: string, patch: OverridePatch, reason: string) => void;
  markReviewed: (id: string) => void;
  removeUseCase: (id: string) => void;
  toggleMemoSelection: (id: string) => void;
  clearMemoSelection: () => void;
  /** Loads the synthetic demo portfolio if the board has never been seeded. */
  seedOnce: (seed: UseCase[]) => void;
  /** Discards everything, including the seed, and re-seeds. */
  resetToSeed: (seed: UseCase[]) => void;
}

function entry(partial: Omit<AuditEntry, "timestamp" | "actor">): AuditEntry {
  return { timestamp: new Date().toISOString(), actor: "human", ...partial };
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      uiLanguage: "en",
      setUiLanguage: (uiLanguage) => set({ uiLanguage }),

      useCases: [],
      memoSelection: [],

      addUseCase: (uc) =>
        set((s) => ({ useCases: [uc, ...s.useCases.filter((u) => u.id !== uc.id)] })),

      /**
       * A human override always costs a reason and always leaves a record.
       *
       * Note what is NOT enforced here: a human may set a tier lower than the
       * deterministic floor. The rule layer constrains the model, not the
       * person accountable for the decision — that is what human-in-command
       * means. What the system does instead is refuse to forget: the override is
       * logged with its reason, and the UI shows the deterministic floor next to
       * the human value so the disagreement stays visible rather than being
       * quietly resolved.
       */
      applyOverride: (id, patch, reason) =>
        set((s) => ({
          useCases: s.useCases.map((uc) => {
            if (uc.id !== id) return uc;

            const changes = (Object.keys(patch) as OverridableField[]).filter(
              (k) => patch[k] !== undefined && patch[k] !== uc[k],
            );
            if (changes.length === 0) return uc;

            const next: UseCase = { ...uc, ...patch };

            next.gdprFlags =
              patch.dataSensitivity !== undefined
                ? gdprFlagsFor(next.dataSensitivity)
                : uc.gdprFlags;

            next.quickWinScore = computeQuickWinScore(
              next.businessValue,
              next.implementationEffort,
              next.aiActTier,
            );

            next.reviewStatus = "human-overridden";
            next.overrideReason = reason.trim();
            next.auditTrail = [
              ...uc.auditTrail,
              ...changes.map((field) =>
                entry({
                  action: `${OVERRIDE_LABELS[field]} overridden — ${reason.trim()}`,
                  before: String(uc[field]),
                  after: String(next[field]),
                }),
              ),
            ];
            return next;
          }),
        })),

      markReviewed: (id) =>
        set((s) => ({
          useCases: s.useCases.map((uc) =>
            uc.id === id
              ? {
                  ...uc,
                  reviewStatus: "human-reviewed",
                  auditTrail: [
                    ...uc.auditTrail,
                    entry({ action: "Assessment confirmed by a human reviewer" }),
                  ],
                }
              : uc,
          ),
        })),

      removeUseCase: (id) =>
        set((s) => ({
          useCases: s.useCases.filter((uc) => uc.id !== id),
          memoSelection: s.memoSelection.filter((m) => m !== id),
        })),

      toggleMemoSelection: (id) =>
        set((s) => ({
          memoSelection: s.memoSelection.includes(id)
            ? s.memoSelection.filter((m) => m !== id)
            : [...s.memoSelection, id],
        })),

      clearMemoSelection: () => set({ memoSelection: [] }),

      seedOnce: (seed) =>
        set((s) => (s.useCases.length > 0 ? s : { useCases: seed })),

      resetToSeed: (seed) => set({ useCases: seed, memoSelection: [] }),
    }),
    {
      name: "ai-compass",
      version: 1,
      // The Gemini API key is deliberately NOT part of this store: persist()
      // writes to localStorage. See src/lib/apiKey.ts.
    },
  ),
);
