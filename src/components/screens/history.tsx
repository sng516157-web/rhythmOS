"use client";

import { useRhythm } from "@/context/rhythm-context";
import { localDateKey } from "@/lib/living-score";
import { projectName } from "@/lib/projects";
import { Button } from "../ui/button";

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function HistoryScreen() {
  const { state, dispatch } = useRhythm();
  const { rhythmHistory, reflections, activeRhythm, profile } = state.data;
  const projects = profile.projects;

  const empty =
    rhythmHistory.length === 0 && !activeRhythm && reflections.length === 0;

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-8 px-2 py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm uppercase tracking-[0.22em] text-[var(--ink-muted)]">
            History
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
            Past rhythms
          </h1>
          <p className="text-[var(--ink-muted)]">
            Stored only in this browser. Useful context for future compositions.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => dispatch({ type: "SET_VIEW", view: "capture" })}
        >
          Back
        </Button>
      </header>

      {empty ? (
        <p className="rounded-3xl border border-dashed border-[var(--line)] px-5 py-8 text-[var(--ink-muted)]">
          No rhythms yet. Compose today&apos;s rhythm to begin.
        </p>
      ) : null}

      {activeRhythm ? (
        <article className="rounded-3xl border border-[var(--accent)]/30 bg-[var(--surface)] px-5 py-4">
          <p className="text-sm text-[var(--ink-muted)]">In progress</p>
          <h2 className="mt-1 font-medium text-[var(--ink)]">{activeRhythm.title}</h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {activeRhythm.status} · {formatDate(activeRhythm.createdAt)}
          </p>
          <Button
            className="mt-3"
            variant="secondary"
            onClick={() =>
              dispatch({
                type: "SET_VIEW",
                view:
                  activeRhythm.status === "active"
                    ? "execute"
                    : activeRhythm.status === "draft"
                      ? "review"
                      : "reflect",
              })
            }
          >
            Resume
          </Button>
        </article>
      ) : null}

      <ul className="space-y-4">
        {rhythmHistory.map((rhythm) => {
          const reflection = reflections.find((r) => r.rhythmId === rhythm.id);
          const threadNames = [
            ...new Set(
              rhythm.notes
                .map((n) => projectName(projects, n.projectId, n.projectName))
                .filter((n): n is string => Boolean(n)),
            ),
          ];
          return (
            <li
              key={rhythm.id}
              className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4"
            >
              <h2 className="font-medium text-[var(--ink)]">{rhythm.title}</h2>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                {formatDate(rhythm.createdAt)} · {rhythm.status}
              </p>
              {threadNames.length > 0 ? (
                <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--ink-faint)]">
                  {threadNames.join(" · ")}
                </p>
              ) : null}
              <p className="mt-2 text-sm text-[var(--ink-muted)]">{rhythm.summary}</p>
              {reflection?.remember ? (
                <p className="mt-3 text-sm text-[var(--ink)]">
                  Remembered for next: {reflection.remember}
                </p>
              ) : null}
              <Button
                className="mt-3"
                variant="ghost"
                onClick={() =>
                  dispatch({
                    type: "OPEN_LIVING_SCORE",
                    date: localDateKey(rhythm.createdAt),
                  })
                }
              >
                View this bar
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
