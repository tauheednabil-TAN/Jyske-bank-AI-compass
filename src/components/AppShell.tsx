import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { ROUTES, type Route } from "../lib/router";
import { useT, type TranslationKey } from "../lib/i18n";
import { useStore } from "../store/useStore";
import {
  IconAbout,
  IconEvaluation,
  IconIntake,
  IconPortfolio,
} from "./ui/Icons";

const NAV: Record<
  Route,
  {
    labelKey: TranslationKey;
    hint: string;
    icon: (p: { className?: string }) => ReactNode;
  }
> = {
  intake: { labelKey: "nav.intake", hint: "Module A", icon: IconIntake },
  portfolio: { labelKey: "nav.portfolio", hint: "Module B", icon: IconPortfolio },
  evaluation: {
    labelKey: "nav.evaluation",
    hint: "Module C",
    icon: IconEvaluation,
  },
  about: { labelKey: "nav.about", hint: "", icon: IconAbout },
};

function CompassMark() {
  return (
    <svg
      viewBox="0 0 32 32"
      className="h-7 w-7 shrink-0"
      aria-hidden="true"
      fill="none"
    >
      <circle cx="16" cy="16" r="13" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M21.2 10.8 13.9 13.9 10.8 21.2 18.1 18.1z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function AppShell({
  route,
  onNavigate,
  banner,
  children,
}: {
  route: Route;
  onNavigate: (r: Route) => void;
  banner?: ReactNode;
  children: ReactNode;
}) {
  const t = useT();

  return (
    <div className="flex min-h-screen bg-canvas">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:border focus:border-line focus:bg-surface focus:px-3 focus:py-2 focus:text-sm"
      >
        {t("shell.skip")}
      </a>

      <aside className="print-hide sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-line bg-surface">
        <div className="flex items-start gap-2.5 px-5 pb-5 pt-6 text-navy">
          <CompassMark />
          <div className="min-w-0">
            <div className="text-[15px] font-semibold leading-tight tracking-tight text-ink">
              AI&nbsp;Compass
            </div>
            <div className="mt-0.5 text-[11px] leading-snug text-ink-subtle">
              {t("shell.tagline")}
            </div>
          </div>
        </div>

        <nav aria-label="Modules" className="flex flex-col gap-0.5 px-3">
          {ROUTES.map((r) => {
            const item = NAV[r];
            const Icon = item.icon;
            const active = route === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => onNavigate(r)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm",
                  "transition-colors duration-150",
                  active
                    ? "bg-navy-tint font-medium text-navy"
                    : "text-ink-muted hover:bg-canvas hover:text-ink",
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-navy" : "text-ink-subtle",
                  )}
                />
                <span className="flex-1 truncate">{t(item.labelKey)}</span>
                {item.hint ? (
                  <span
                    className={cn(
                      "text-[10px] tabular",
                      active ? "text-navy/60" : "text-ink-subtle/70",
                    )}
                  >
                    {item.hint}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3 border-t border-line px-5 py-4">
          <LanguageSwitch />
          <p className="text-[11px] leading-relaxed text-ink-subtle">
            {t("shell.synthetic")}
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {banner}
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}

/**
 * Interface language switch.
 *
 * Deliberately in the sidebar footer and not next to the intake form's language
 * toggle, because they control different things: this one sets the chrome, that
 * one sets the language a specific assessment is written in. Putting them side
 * by side would imply they are the same setting.
 */
function LanguageSwitch() {
  const t = useT();
  const language = useStore((s) => s.uiLanguage);
  const setLanguage = useStore((s) => s.setUiLanguage);

  return (
    <div>
      <span className="label-caps mb-1.5 block">{t("shell.language")}</span>
      <div
        role="radiogroup"
        aria-label={t("shell.language")}
        className="inline-flex rounded-md border border-line p-0.5"
      >
        {(["en", "da"] as const).map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={language === l}
            onClick={() => setLanguage(l)}
            className={cn(
              "rounded px-2.5 py-0.5 text-[11px] font-medium transition-colors",
              language === l
                ? "bg-navy text-white"
                : "text-ink-subtle hover:text-ink",
            )}
          >
            {l === "en" ? "EN" : "DA"}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Page-level heading used by every module for a consistent rhythm. */
export function PageHeader({
  title,
  lede,
  actions,
}: {
  title: string;
  lede: string;
  actions?: ReactNode;
}) {
  return (
    <div className="print-hide flex items-end justify-between gap-6 border-b border-line bg-surface px-8 py-6">
      <div className="max-w-2xl">
        <h1 className="text-xl font-semibold text-ink">{title}</h1>
        <p className="mt-1.5 text-sm text-ink-muted">{lede}</p>
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
