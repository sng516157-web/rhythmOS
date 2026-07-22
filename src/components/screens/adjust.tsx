"use client";

import { useRhythm } from "@/context/rhythm-context";
import { assumptionLooksSoft } from "@/lib/prompts";
import { ProjectLabel } from "../project-label";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";

export function AdjustScreen() {
  const { state, dispatch, adjustRhythm } = useRhythm();
  const rhythm = state.data.activeRhythm;
  const projects = state.data.profile.projects;
  const correction = state.adjustmentDraft;
  const softHint =
    rhythm != null &&
    rhythm.assumptions.some((item) => !assumptionLooksSoft(item));

  if (!rhythm) {
    return (
      <section className="mx-auto max-w-lg px-2 py-16 text-center">
        <p className="text-[var(--ink-muted)]">Nothing to adjust yet.</p>
        <Button className="mt-4" onClick={() => dispatch({ type: "SET_VIEW", view: "capture" })}>
          Start over
        </Button>
      </section>
    );
  }

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-8 px-2 py-8">
      <header className="space-y-2">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--ink-muted)]">
          Adjust
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
          Shape the composition
        </h1>
        <p className="text-[var(--ink-muted)]">
          Edit notes directly, reorder with buttons, or describe a change in
          ordinary language.
        </p>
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
              Some lines read firmer than a guess — describe a correction below
              if needed.
            </p>
          ) : null}
        </div>
      ) : null}

      <ul className="space-y-4">
        {rhythm.notes.map((note, index) => (
          <li
            key={note.id}
            className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="flex flex-wrap items-center gap-2 text-sm text-[var(--ink-faint)]">
                {note.type === "rest" ? "Rest" : "Note"} {index + 1}
                <ProjectLabel
                projectId={note.projectId}
                projectName={note.projectName}
                projects={projects}
              />
              </span>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="ghost"
                  className="px-3 py-1.5"
                  aria-label={`Move ${note.title} up`}
                  disabled={index === 0}
                  onClick={() =>
                    dispatch({
                      type: "REORDER_NOTE",
                      noteId: note.id,
                      direction: "up",
                    })
                  }
                >
                  Up
                </Button>
                <Button
                  variant="ghost"
                  className="px-3 py-1.5"
                  aria-label={`Move ${note.title} down`}
                  disabled={index === rhythm.notes.length - 1}
                  onClick={() =>
                    dispatch({
                      type: "REORDER_NOTE",
                      noteId: note.id,
                      direction: "down",
                    })
                  }
                >
                  Down
                </Button>
                <Button
                  variant="ghost"
                  className="px-3 py-1.5"
                  aria-label={`Remove ${note.title}`}
                  onClick={() =>
                    dispatch({ type: "REMOVE_NOTE", noteId: note.id })
                  }
                >
                  Remove
                </Button>
              </div>
            </div>
            <label className="mb-2 block text-sm text-[var(--ink-muted)]" htmlFor={`title-${note.id}`}>
              Title
            </label>
            <input
              id={`title-${note.id}`}
              className="mb-3 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              value={note.title}
              onChange={(e) =>
                dispatch({
                  type: "UPDATE_NOTE",
                  noteId: note.id,
                  patch: { title: e.target.value },
                })
              }
            />
            <label className="mb-2 block text-sm text-[var(--ink-muted)]" htmlFor={`desc-${note.id}`}>
              Description
            </label>
            <input
              id={`desc-${note.id}`}
              className="mb-3 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              value={note.description ?? ""}
              onChange={(e) =>
                dispatch({
                  type: "UPDATE_NOTE",
                  noteId: note.id,
                  patch: { description: e.target.value },
                })
              }
            />
            <label className="mb-2 block text-sm text-[var(--ink-muted)]" htmlFor={`intention-${note.id}`}>
              Intention
            </label>
            <input
              id={`intention-${note.id}`}
              className="mb-3 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              value={note.intention ?? ""}
              onChange={(e) =>
                dispatch({
                  type: "UPDATE_NOTE",
                  noteId: note.id,
                  patch: { intention: e.target.value },
                })
              }
            />
            {note.type === "note" ? (
              <>
                <label
                  className="mb-2 block text-sm text-[var(--ink-muted)]"
                  htmlFor={`role-${note.id}`}
                >
                  Label
                </label>
                <select
                  id={`role-${note.id}`}
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  value={note.role ?? ""}
                  onChange={(e) =>
                    dispatch({
                      type: "UPDATE_NOTE",
                      noteId: note.id,
                      patch: {
                        role: (e.target.value || "") as
                          | ""
                          | "anchor"
                          | "deep"
                          | "admin"
                          | "optional",
                      },
                    })
                  }
                >
                  <option value="">None</option>
                  <option value="anchor">Fixed</option>
                  <option value="deep">Deep focus</option>
                  <option value="admin">Quick</option>
                  <option value="optional">Optional</option>
                </select>
              </>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-3">
        <Button
          variant="secondary"
          onClick={() => dispatch({ type: "ADD_NOTE", noteType: "note" })}
        >
          Add note
        </Button>
        <Button
          variant="secondary"
          onClick={() => dispatch({ type: "ADD_NOTE", noteType: "rest" })}
        >
          Add rest
        </Button>
      </div>

      <Textarea
        label="Natural-language adjustment"
        hint='Example: "Put the gym earlier and make the work section less intense."'
        value={correction}
        onChange={(e) =>
          dispatch({ type: "SET_ADJUSTMENT_DRAFT", value: e.target.value })
        }
      />

      {state.aiError ? (
        <p className="rounded-2xl border border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]" role="alert">
          {state.aiError}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button
          disabled={!correction.trim() || state.isGenerating}
          onClick={() => adjustRhythm(correction.trim())}
        >
          Apply with AI
        </Button>
        <Button onClick={() => dispatch({ type: "SET_VIEW", view: "review" })}>
          Done adjusting
        </Button>
        {rhythm.status === "active" ? (
          <Button
            variant="ghost"
            onClick={() => dispatch({ type: "SET_VIEW", view: "execute" })}
          >
            Back to rhythm
          </Button>
        ) : null}
      </div>
    </section>
  );
}
