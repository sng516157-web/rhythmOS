"use client";

import { useRhythm } from "@/context/rhythm-context";
import { assumptionLooksSoft } from "@/lib/prompts";
import { ProjectLabel } from "../project-label";
import { RoleChip } from "../role-chip";
import { Button } from "../ui/button";

export function ReviewScreen() {
  const { state, dispatch, regenerate } = useRhythm();
  const rhythm = state.data.activeRhythm;
  const projects = state.data.profile.projects;
  const softHint =
    rhythm != null &&
    rhythm.assumptions.some((item) => !assumptionLooksSoft(item));

  if (!rhythm) {
    return (
      <section className="mx-auto max-w-lg px-2 py-16 text-center">
        <p className="text-[var(--ink-muted)]">No rhythm to review yet.</p>
        <Button className="mt-4" onClick={() => dispatch({ type: "SET_VIEW", view: "capture" })}>
          Capture context
        </Button>
      </section>
    );
  }

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-8 px-2 py-8">
      <header className="space-y-3">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--ink-muted)]">
          Proposed rhythm
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
          {rhythm.title}
        </h1>
        <p className="text-[var(--ink-muted)] leading-relaxed">{rhythm.summary}</p>
      </header>

      {rhythm.assumptions.length > 0 ? (
        <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4">
          <h2 className="mb-2 text-sm font-medium text-[var(--ink)]">
            Assumptions
          </h2>
          <ul className="space-y-2 text-[var(--ink-muted)]">
            {rhythm.assumptions.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {softHint ? (
            <p className="mt-2 text-sm text-[var(--ink-faint)]">
              Some lines read firmer than a guess — adjust if needed. You can
              still begin.
            </p>
          ) : null}
          <p className="mt-3 text-sm text-[var(--ink)]">
            Does this rhythm feel right?
          </p>
        </div>
      ) : null}

      {rhythm.explanations && rhythm.explanations.length > 0 ? (
        <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4">
          <h2 className="mb-2 text-sm font-medium text-[var(--ink)]">
            Why this order
          </h2>
          <ul className="space-y-2 text-sm text-[var(--ink-muted)]">
            {rhythm.explanations.map((item) => (
              <li key={item.id}>{item.text}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <ol className="space-y-3">
        {rhythm.notes.map((note, index) => (
          <li
            key={note.id}
            className="flex gap-4 rounded-2xl border border-transparent px-1 py-2"
          >
            <span className="mt-1 w-6 shrink-0 text-sm text-[var(--ink-faint)]">
              {index + 1}
            </span>
            <div>
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <ProjectLabel
                  projectId={note.projectId}
                  projectName={note.projectName}
                  projects={projects}
                />
                <RoleChip role={note.role} />
              </div>
              <p className="font-medium text-[var(--ink)]">
                {note.type === "rest" ? `Rest · ${note.title}` : note.title}
              </p>
              {note.description ? (
                <p className="text-sm text-[var(--ink-muted)]">{note.description}</p>
              ) : null}
              {note.intention ? (
                <p className="mt-1 text-sm text-[var(--ink-faint)]">
                  {note.intention}
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      {state.aiError ? (
        <p className="rounded-2xl border border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]" role="alert">
          {state.aiError}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => dispatch({ type: "BEGIN" })}>Yes, begin</Button>
        <Button
          variant="secondary"
          onClick={() => dispatch({ type: "SET_VIEW", view: "adjust" })}
        >
          Adjust
        </Button>
        <Button variant="ghost" onClick={() => regenerate()} disabled={state.isGenerating}>
          Regenerate
        </Button>
      </div>
    </section>
  );
}
