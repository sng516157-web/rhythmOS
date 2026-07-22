"use client";

import { useState } from "react";
import { useRhythm } from "@/context/rhythm-context";
import {
  activeFocus,
  addDaysDateKey,
  DEFAULT_FOCUS_DAYS,
  formatFocusEndLabel,
  MAX_PROJECTS,
  todayDateKey,
} from "@/lib/projects";
import { Button } from "../ui/button";

export function ProjectsScreen() {
  const { state, dispatch } = useRhythm();
  const projects = state.data.profile.projects;
  const focus = activeFocus(
    state.data.profile.focus,
    projects,
    todayDateKey(),
  );
  const [newName, setNewName] = useState("");
  const [focusProjectId, setFocusProjectId] = useState(
    focus?.projectId ?? projects[0]?.id ?? "",
  );

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-8 px-2 py-8">
      <header className="space-y-2">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--ink-muted)]">
          Projects
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
          Threads &amp; focus
        </h1>
        <p className="text-[var(--ink-muted)]">
          Optional soft threads for multi-project days. Capture still works
          without them.
        </p>
      </header>

      {projects.length === 0 ? (
        <p className="text-sm text-[var(--ink-faint)]">
          No projects yet — add one when a thread keeps returning.
        </p>
      ) : (
        <ul className="space-y-3">
          {projects.map((project) => (
            <li
              key={project.id}
              className="flex flex-wrap items-center gap-2 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3"
            >
              <input
                type="text"
                value={project.name}
                maxLength={80}
                aria-label={`Rename ${project.name}`}
                onChange={(e) =>
                  dispatch({
                    type: "RENAME_PROJECT",
                    id: project.id,
                    name: e.target.value,
                  })
                }
                className="min-w-[10rem] flex-1 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              />
              <Button
                variant="ghost"
                className="px-3 py-2 text-sm"
                onClick={() =>
                  dispatch({ type: "REMOVE_PROJECT", id: project.id })
                }
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      {projects.length < MAX_PROJECTS ? (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1.5 text-sm text-[var(--ink-muted)]">
            New project
            <input
              type="text"
              value={newName}
              maxLength={80}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. RhythmOS"
              className="w-48 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            />
          </label>
          <Button
            variant="secondary"
            disabled={!newName.trim()}
            onClick={() => {
              dispatch({ type: "ADD_PROJECT", name: newName });
              setNewName("");
            }}
          >
            Add
          </Button>
        </div>
      ) : (
        <p className="text-sm text-[var(--ink-faint)]">
          Cap of {MAX_PROJECTS} projects.
        </p>
      )}

      <div className="space-y-4 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4">
        <div>
          <h2 className="font-medium text-[var(--ink)]">Focus</h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Optional {DEFAULT_FOCUS_DAYS}-day sprint. Daily rhythms lean toward
            one project until it ends.
          </p>
        </div>
        {focus ? (
          <div className="space-y-3">
            <p className="text-sm text-[var(--ink)]">
              Focus through {formatFocusEndLabel(focus.endsOn)} ·{" "}
              {projects.find((p) => p.id === focus.projectId)?.name ?? "—"}
            </p>
            <label className="flex flex-col gap-1.5 text-sm text-[var(--ink-muted)]">
              Ends on
              <input
                type="date"
                value={focus.endsOn}
                min={todayDateKey()}
                onChange={(e) => {
                  const endsOn = e.target.value;
                  if (!endsOn) return;
                  dispatch({
                    type: "SET_FOCUS",
                    projectId: focus.projectId,
                    endsOn,
                  });
                }}
                className="w-44 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              />
            </label>
            <Button
              variant="secondary"
              onClick={() => dispatch({ type: "CLEAR_FOCUS" })}
            >
              Clear focus
            </Button>
          </div>
        ) : projects.length === 0 ? (
          <p className="text-sm text-[var(--ink-faint)]">
            Add a project first to set a focus.
          </p>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1.5 text-sm text-[var(--ink-muted)]">
              Project
              <select
                value={focusProjectId || projects[0]?.id}
                onChange={(e) => setFocusProjectId(e.target.value)}
                className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <Button
              onClick={() => {
                const id = focusProjectId || projects[0]?.id;
                if (!id) return;
                dispatch({
                  type: "SET_FOCUS",
                  projectId: id,
                  endsOn: addDaysDateKey(todayDateKey(), DEFAULT_FOCUS_DAYS),
                });
              }}
            >
              Set {DEFAULT_FOCUS_DAYS}-day focus
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
