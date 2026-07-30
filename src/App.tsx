import { Suspense, lazy } from "react";
import { AppShell } from "./components/AppShell";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { KeyBanner } from "./components/KeyBanner";
import { useRoute } from "./lib/router";
import { IntakePage } from "./modules/intake/IntakePage";

/*
 * Intake is the landing route and is bundled eagerly. Portfolio and Evaluation
 * both pull in Recharts, which is larger than everything else in the app put
 * together — splitting them keeps the first paint on the route a reviewer
 * actually lands on, and the chunks are fetched while they read the intake form.
 */
const PortfolioPage = lazy(() =>
  import("./modules/portfolio/PortfolioPage").then((m) => ({
    default: m.PortfolioPage,
  })),
);
const EvaluationPage = lazy(() =>
  import("./modules/evaluation/EvaluationPage").then((m) => ({
    default: m.EvaluationPage,
  })),
);
const AboutPage = lazy(() =>
  import("./modules/about/AboutPage").then((m) => ({ default: m.AboutPage })),
);

const MODULE_NAME = {
  intake: "Intake & Triage",
  portfolio: "Portfolio Board",
  evaluation: "Evaluation Lab",
  about: "About",
} as const;

export default function App() {
  const [route, go] = useRoute();

  return (
    <AppShell route={route} onNavigate={go} banner={<KeyBanner />}>
      {/* Keyed so a crash in one module resets cleanly when the user navigates. */}
      <ErrorBoundary key={route} module={MODULE_NAME[route]}>
        <Suspense fallback={<RouteFallback />}>
          {route === "intake" ? <IntakePage /> : null}
          {route === "portfolio" ? <PortfolioPage /> : null}
          {route === "evaluation" ? <EvaluationPage /> : null}
          {route === "about" ? <AboutPage /> : null}
        </Suspense>
      </ErrorBoundary>
    </AppShell>
  );
}

/** Matches the shape of a page header so the layout does not jump on load. */
function RouteFallback() {
  return (
    <div aria-busy="true">
      <div className="border-b border-line bg-surface px-8 py-6">
        <div className="h-6 w-56 animate-pulse rounded bg-line" />
        <div className="mt-2.5 h-4 w-[28rem] animate-pulse rounded bg-line/70" />
      </div>
      <div className="px-8 py-6">
        <div className="h-64 animate-pulse rounded-lg border border-line bg-surface" />
      </div>
    </div>
  );
}
