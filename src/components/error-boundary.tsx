"use client";

import { Component, type ReactNode } from "react";
import { Button } from "./ui/button";

type Props = { children: ReactNode };
type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 px-6 py-16">
          <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
            Something slipped
          </h1>
          <p className="text-[var(--ink-muted)]">
            RhythmOS hit an unexpected error. Your local data should still be
            intact. Reload to continue.
          </p>
          <Button onClick={() => window.location.reload()}>Reload</Button>
        </main>
      );
    }
    return this.props.children;
  }
}
