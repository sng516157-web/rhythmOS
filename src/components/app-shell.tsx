"use client";

import { useRhythm } from "@/context/rhythm-context";
import { ScoreDemoScreen } from "./screens/score-demo";
import { StorageRecovery } from "./storage-recovery";
import { AdjustScreen } from "./screens/adjust";
import { CaptureScreen } from "./screens/capture";
import { ExecuteScreen } from "./screens/execute";
import { GeneratingScreen } from "./screens/generating";
import { HistoryScreen } from "./screens/history";
import { LivingScoreScreen } from "./screens/living-score";
import { ProjectsScreen } from "./screens/projects";
import { ReflectScreen } from "./screens/reflect";
import { ReviewScreen } from "./screens/review";
import { SettingsScreen } from "./screens/settings";
import { WelcomeScreen } from "./screens/welcome";
import { FounderLetterModal } from "./founder-letter-modal";
import { Button } from "./ui/button";
import type { AppView } from "@/lib/types";

function Screen() {
  const { state } = useRhythm();
  switch (state.view) {
    case "welcome":
      return <WelcomeScreen />;
    case "score-demo":
      return <ScoreDemoScreen replay={state.scoreDemoReplay} />;
    case "capture":
      return <CaptureScreen />;
    case "generating":
      return <GeneratingScreen />;
    case "review":
      return <ReviewScreen />;
    case "adjust":
      return <AdjustScreen />;
    case "execute":
      return <ExecuteScreen />;
    case "reflect":
      return <ReflectScreen />;
    case "history":
      return <HistoryScreen />;
    case "projects":
      return <ProjectsScreen />;
    case "living-score":
      return <LivingScoreScreen />;
    case "settings":
      return <SettingsScreen />;
    default:
      return <CaptureScreen />;
  }
}

const DAILY: AppView[] = [
  "capture",
  "review",
  "adjust",
  "execute",
  "reflect",
  "generating",
];

function navClass(active: boolean) {
  return active
    ? "px-3 py-2 text-[var(--ink)]"
    : "px-3 py-2 text-[var(--ink-muted)]";
}

export function AppShell() {
  const { state, dispatch } = useRhythm();

  if (!state.hydrated) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg items-center justify-center px-6">
        <p className="text-[var(--ink-muted)]" aria-live="polite">
          Opening RhythmOS…
        </p>
      </main>
    );
  }

  if (state.recovery === "malformed") {
    return <StorageRecovery />;
  }

  const hideChrome =
    state.view === "welcome" ||
    state.view === "score-demo" ||
    state.view === "generating";

  const todayActive = DAILY.includes(state.view);

  return (
    <div className="relative min-h-dvh">
      <div className="staff-motif pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto flex min-h-dvh max-w-3xl flex-col px-4 sm:px-6">
        {!hideChrome ? (
          <header className="flex items-center justify-between gap-2 py-5">
            <button
              type="button"
              className="shrink-0 font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              onClick={() =>
                dispatch({
                  type: "SET_VIEW",
                  view:
                    state.data.activeRhythm?.status === "active"
                      ? "execute"
                      : state.data.profile.hasSeenWelcome
                        ? "capture"
                        : "welcome",
                })
              }
            >
              RhythmOS
            </button>
            <nav className="flex flex-wrap items-center justify-end gap-0.5" aria-label="App">
              <Button
                variant="ghost"
                className={navClass(todayActive)}
                aria-current={todayActive ? "page" : undefined}
                onClick={() =>
                  dispatch({
                    type: "SET_VIEW",
                    view:
                      state.data.activeRhythm?.status === "active"
                        ? "execute"
                        : "capture",
                  })
                }
              >
                Compose
              </Button>
              <Button
                variant="ghost"
                className={navClass(state.view === "living-score")}
                aria-current={state.view === "living-score" ? "page" : undefined}
                onClick={() =>
                  dispatch({ type: "SET_VIEW", view: "living-score" })
                }
              >
                Score
              </Button>
              <Button
                variant="ghost"
                className={navClass(state.view === "projects")}
                aria-current={state.view === "projects" ? "page" : undefined}
                onClick={() => dispatch({ type: "SET_VIEW", view: "projects" })}
              >
                Projects
              </Button>
              <Button
                variant="ghost"
                className={navClass(state.view === "history")}
                aria-current={state.view === "history" ? "page" : undefined}
                onClick={() => dispatch({ type: "SET_VIEW", view: "history" })}
              >
                History
              </Button>
              <Button
                variant="ghost"
                className={navClass(state.view === "settings")}
                aria-current={state.view === "settings" ? "page" : undefined}
                onClick={() => dispatch({ type: "SET_VIEW", view: "settings" })}
              >
                Settings
              </Button>
            </nav>
          </header>
        ) : null}

        <main className="flex-1 pb-16">
          <Screen />
        </main>
      </div>
      <FounderLetterModal />
    </div>
  );
}
