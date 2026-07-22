"use client";

import { useEffect, useState } from "react";
import { useRhythm } from "@/context/rhythm-context";
import { generateLivingScoreBar } from "@/lib/living-score";
import { playCompleteNote } from "@/lib/play-complete-note";
import { currentNoteIndex, progressCounts } from "@/lib/rhythm";
import { LivingScoreBarView } from "../living-score-bar";
import { NoteTimer } from "../note-timer";
import { ProjectLabel } from "../project-label";
import { RoleChip } from "../role-chip";
import { Button } from "../ui/button";

export function ExecuteScreen() {
  const { state, dispatch, recomposeRemaining } = useRhythm();
  const rhythm = state.data.activeRhythm;
  const projects = state.data.profile.projects;
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    if (!pulse) return;
    const id = window.setTimeout(() => setPulse(false), 600);
    return () => window.clearTimeout(id);
  }, [pulse]);

  if (!rhythm) {
    return (
      <section className="mx-auto max-w-lg px-2 py-16 text-center">
        <p className="text-[var(--ink-muted)]">No active rhythm.</p>
        <Button className="mt-4" onClick={() => dispatch({ type: "SET_VIEW", view: "capture" })}>
          Compose one
        </Button>
      </section>
    );
  }

  const index = currentNoteIndex(rhythm);
  const current = index >= 0 ? rhythm.notes[index] : null;
  const prev = index > 0 ? rhythm.notes[index - 1] : null;
  const next =
    index >= 0 && index < rhythm.notes.length - 1
      ? rhythm.notes[index + 1]
      : null;
  const { done, total } = progressCounts(rhythm);
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const todayBar = generateLivingScoreBar(rhythm);
  const showBar = todayBar.events.length > 0;

  return (
    <section className="mx-auto flex max-w-xl flex-col gap-8 px-2 py-8">
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-3 text-sm text-[var(--ink-muted)]">
          <span>{rhythm.title}</span>
          <span aria-live="polite">
            {done} of {total}
          </span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-[var(--line)]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="Rhythm progress"
        >
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500 ease-out motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </div>
      </header>

      {state.suggestReshape ? (
        <div
          className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] px-4 py-3"
          role="status"
        >
          <p className="text-sm text-[var(--ink)]">
            Things changed. Reshape what&apos;s left?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              disabled={state.isGenerating}
              onClick={() => recomposeRemaining()}
            >
              Reshape what&apos;s left
            </Button>
            <Button
              variant="ghost"
              onClick={() => dispatch({ type: "DISMISS_RESHAPE" })}
            >
              Keep as is
            </Button>
          </div>
        </div>
      ) : null}

      <div className="relative flex min-h-[42dvh] flex-col items-stretch justify-center gap-6">
        {prev ? (
          <p className="truncate text-center text-sm text-[var(--ink-faint)]">
            {prev.type === "rest" ? `Rest · ${prev.title}` : prev.title}
          </p>
        ) : (
          <p className="text-center text-sm text-[var(--ink-faint)]">Beginning</p>
        )}

        <article
          className={`note-focus rounded-[2rem] border border-[var(--line)] bg-[var(--surface)] px-6 py-10 text-center shadow-sm ${pulse ? "ring-2 ring-[var(--accent)]/40" : ""}`}
        >
          {current ? (
            <>
              <p className="mb-3 text-xs uppercase tracking-[0.2em] text-[var(--ink-muted)]">
                {current.type === "rest" ? "Rest" : "Current note"} · {index + 1}/
                {total}
              </p>
              <div className="mb-2 flex flex-wrap items-center justify-center gap-2">
                <ProjectLabel
                  projectId={current.projectId}
                  projectName={current.projectName}
                  projects={projects}
                />
                <RoleChip role={current.role} />
              </div>
              <h1 className="font-[family-name:var(--font-display)] text-3xl leading-snug text-[var(--ink)] sm:text-4xl">
                {current.title}
              </h1>
              {current.description ? (
                <p className="mx-auto mt-4 max-w-md text-[var(--ink-muted)] leading-relaxed">
                  {current.description}
                </p>
              ) : null}
              {current.intention ? (
                <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-faint)]">
                  {current.intention}
                </p>
              ) : null}
            </>
          ) : (
            <>
              <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
                Rhythm complete
              </h1>
              <p className="mt-3 text-[var(--ink-muted)]">
                Ready for a short reflection when you are.
              </p>
            </>
          )}
        </article>

        {next ? (
          <p className="truncate text-center text-sm text-[var(--ink-faint)]">
            Next · {next.type === "rest" ? `Rest · ${next.title}` : next.title}
          </p>
        ) : (
          <p className="text-center text-sm text-[var(--ink-faint)]">Then rest</p>
        )}
      </div>

      {showBar ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-faint)]">
            This rhythm&apos;s bar so far
          </p>
          <LivingScoreBarView bar={todayBar} compact />
          <p className="sr-only">
            A quiet preview of completed notes and rests — not a grade.
          </p>
        </div>
      ) : null}

      {current ? <NoteTimer /> : null}

      {state.aiError ? (
        <p
          className="rounded-2xl border border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
          role="alert"
        >
          {state.aiError}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {current ? (
          <>
            <Button
              onClick={() => {
                playCompleteNote({
                  step: done,
                  soft: current.type === "rest",
                });
                setPulse(true);
                dispatch({ type: "COMPLETE_NOTE" });
              }}
            >
              Complete {current.type === "rest" ? "rest" : "note"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setPulse(true);
                dispatch({ type: "CARRY_NOTE" });
              }}
            >
              Carry forward
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setPulse(true);
                dispatch({ type: "SKIP_NOTE" });
              }}
            >
              Skip
            </Button>
            <Button
              variant="ghost"
              onClick={() => dispatch({ type: "ADD_REST" })}
            >
              Add a rest
            </Button>
          </>
        ) : (
          <Button onClick={() => dispatch({ type: "SET_VIEW", view: "reflect" })}>
            Reflect
          </Button>
        )}
        <Button
          variant="ghost"
          onClick={() => dispatch({ type: "SET_VIEW", view: "adjust" })}
        >
          Adjust rhythm
        </Button>
        <Button variant="ghost" onClick={() => dispatch({ type: "END_DAY" })}>
          End this rhythm
        </Button>
      </div>
    </section>
  );
}
