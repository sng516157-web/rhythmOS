"use client";

import { useMemo } from "react";
import { useRhythm } from "@/context/rhythm-context";
import { previousCompositionReminders } from "@/lib/lookback";
import {
  activeFocus,
  DEFAULT_FOCUS_DAYS,
  todayDateKey,
} from "@/lib/projects";
import { FocusBanner } from "../project-label";
import { LookBackSection } from "../look-back-section";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";

const EXAMPLE =
  "Morning’s clearer than afternoon. Need a deep stretch on the prototype, a few admin replies, gym around 6 if possible, and a real break after lunch. Keep evening light.";

const PROMPTS_OPEN = [
  "What is taking up space in your mind?",
  "Is there anything you need to protect time or energy for?",
  "What would make today feel meaningful?",
];

const PROMPTS_FOCUS = [
  "What is the next clear step on your focus?",
  "What needs protecting so the spine stays intact?",
  "Where should a rest sit today?",
];

const PROMPTS_MULTI = [
  "Which threads actually matter today?",
  "Where do you need rests between switches?",
  "What would make today feel meaningful?",
];

export function CaptureScreen() {
  const { state, generateRhythm, dispatch } = useRhythm();
  const value = state.draftInput;
  const projects = state.data.profile.projects;
  const focus = activeFocus(
    state.data.profile.focus,
    projects,
    todayDateKey(),
  );
  const focusProject = focus
    ? projects.find((p) => p.id === focus.projectId)
    : undefined;

  const reminders = useMemo(
    () =>
      previousCompositionReminders(
        state.data.rhythmHistory,
        state.data.reflections,
      ),
    [state.data.rhythmHistory, state.data.reflections],
  );

  const prompts = focus
    ? PROMPTS_FOCUS
    : projects.length > 1
      ? PROMPTS_MULTI
      : PROMPTS_OPEN;

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-6 px-2 py-8">
      <header className="space-y-3">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--ink-muted)]">
          Today ·{" "}
          {new Intl.DateTimeFormat(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
          }).format(new Date())}
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)] sm:text-4xl">
          What would you like to make progress on today?
        </h1>
        <p className="text-[var(--ink-muted)]">
          RhythmOS drafts a flexible sequence — not a calendar. Mention what
          matters, any fixed times, and where you need rest.
        </p>
      </header>

      {focus && focusProject ? (
        <FocusBanner projectName={focusProject.name} endsOn={focus.endsOn} />
      ) : null}

      {reminders.length > 0 ? (
        <aside className="space-y-2 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/60 px-4 py-3">
          <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            From last reflection
          </p>
          <ul className="flex flex-col gap-1.5">
            {reminders.map((line) => (
              <li
                key={line}
                className="text-sm leading-relaxed text-[var(--ink)]"
              >
                {line}
              </li>
            ))}
          </ul>
        </aside>
      ) : null}

      <Textarea
        label="Your context"
        value={value}
        onChange={(e) =>
          dispatch({ type: "SET_DRAFT_INPUT", value: e.target.value })
        }
        placeholder="Write it the way you'd say it out loud — what's on your mind, what you hope to move, and what you need to protect."
      />

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          className="px-3 py-1.5 text-sm"
          onClick={() =>
            dispatch({ type: "SET_DRAFT_INPUT", value: EXAMPLE })
          }
        >
          Use example
        </Button>
        <p className="text-sm text-[var(--ink-faint)]">
          Detail optional. Projects, meals, gym, rest — all fine to include.
        </p>
      </div>

      <ul className="flex flex-col gap-1.5 px-1">
        {prompts.map((prompt) => (
          <li key={prompt} className="text-sm text-[var(--ink-muted)]">
            {prompt}
          </li>
        ))}
      </ul>

      {state.aiError ? (
        <p
          className="rounded-2xl border border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
          role="alert"
        >
          {state.aiError}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button
          disabled={!value.trim() || state.isGenerating}
          onClick={() => generateRhythm(value.trim())}
        >
          Compose rhythm
        </Button>
        {projects.length === 0 ? (
          <Button
            variant="ghost"
            onClick={() => dispatch({ type: "SET_VIEW", view: "projects" })}
          >
            Add projects
          </Button>
        ) : null}
      </div>

      {projects.length > 0 && !focus ? (
        <p className="text-sm text-[var(--ink-faint)]">
          Optional: set a {DEFAULT_FOCUS_DAYS}-day focus in Projects (
          {projects.map((p) => p.name).join(", ")}).
        </p>
      ) : null}

      <LookBackSection />
    </section>
  );
}
