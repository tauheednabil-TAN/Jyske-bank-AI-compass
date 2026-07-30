import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "./ui/Button";
import { IconAlert } from "./ui/Icons";

type Props = { module: string; children: ReactNode };
type State = { error: Error | null };

/**
 * One boundary per module. A failure in the Evaluation Lab must not take the
 * Portfolio board down with it, and the user must always see what broke rather
 * than a white screen.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[AI Compass] ${this.props.module} crashed`, error, info);
  }

  override render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="px-8 py-10">
        <div className="max-w-xl rounded-lg border border-risk-high/30 bg-risk-high-tint p-5">
          <div className="flex items-center gap-2 text-risk-high">
            <IconAlert className="h-4 w-4" />
            <h2 className="text-sm font-semibold">
              {this.props.module} could not render
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            The rest of the application is unaffected. Technical detail:
          </p>
          <pre className="mt-3 overflow-x-auto rounded-md border border-risk-high/20 bg-surface p-3 font-mono text-[11px] leading-relaxed text-ink-muted">
            {error.message}
          </pre>
          <div className="mt-4 flex gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => this.setState({ error: null })}
            >
              Retry
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => window.location.reload()}
            >
              Reload app
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
