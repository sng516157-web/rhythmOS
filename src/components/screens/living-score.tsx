"use client";

import { useEffect, useMemo, useState } from "react";
import { useRhythm } from "@/context/rhythm-context";
import {
  buildWeekSlots,
  formatDateKey,
  generateLivingScoreBar,
  LIVING_SCORE_RULES,
  shiftWeek,
  weekStartMonday,
} from "@/lib/living-score";
import {
  playLivingScoreBar,
  playLivingScoreBars,
  setPlaybackStateListener,
  stopLivingScorePlayback,
} from "@/lib/living-score-audio";
import { LivingScoreBarView } from "../living-score-bar";
import { Button } from "../ui/button";

function weekAnchorFromFocus(focus: string | null): Date {
  if (!focus) return new Date();
  const d = new Date(focus + "T12:00:00");
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export function LivingScoreScreen() {
  const { state, dispatch } = useRhythm();
  const [weekOffset, setWeekOffset] = useState(0);
  const [playing, setPlaying] = useState(false);

  const focusDate = state.scoreFocusDate;

  const weekAnchor = useMemo(() => {
    const base = weekAnchorFromFocus(focusDate);
    return shiftWeek(base, weekOffset);
  }, [focusDate, weekOffset]);

  const rhythms = useMemo(() => {
    const list = [...state.data.rhythmHistory];
    if (state.data.activeRhythm) list.unshift(state.data.activeRhythm);
    return list;
  }, [state.data.activeRhythm, state.data.rhythmHistory]);

  const slots = useMemo(
    () => buildWeekSlots(rhythms, weekAnchor),
    [rhythms, weekAnchor],
  );

  const selectedDate = useMemo(() => {
    if (focusDate && slots.some((s) => s.date === focusDate)) return focusDate;
    const withBar = slots.find((s) => s.bar);
    return withBar?.date ?? slots[0]?.date ?? null;
  }, [focusDate, slots]);

  useEffect(() => {
    setPlaybackStateListener((s) => {
      // Defer so React purity lint doesn't see sync setState in the effect body
      queueMicrotask(() => setPlaying(s === "playing"));
    });
    return () => {
      setPlaybackStateListener(null);
      stopLivingScorePlayback();
    };
  }, []);

  const selectedSlot = slots.find((s) => s.date === selectedDate) ?? null;
  const weekLabel = (() => {
    const start = weekStartMonday(weekAnchor);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const fmt = new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
    });
    return `${fmt.format(start)} – ${fmt.format(end)}`;
  })();

  const hasAny = slots.some((s) => s.bar != null);

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-8 px-2 py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm uppercase tracking-[0.22em] text-[var(--ink-muted)]">
            Living Score
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
            Your composition
          </h1>
          <p className="max-w-md text-[var(--ink-muted)]">
            Each day becomes a bar. A fuller bar does not mean a better day —
            each bar reflects the shape of the day you lived.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => dispatch({ type: "SET_VIEW", view: "capture" })}
        >
          Back
        </Button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          className="px-3 py-2"
          aria-label="Previous week"
          onClick={() => {
            stopLivingScorePlayback();
            setWeekOffset((n) => n - 1);
          }}
        >
          Previous week
        </Button>
        <p className="text-sm text-[var(--ink-muted)]">{weekLabel}</p>
        <Button
          variant="ghost"
          className="px-3 py-2"
          aria-label="Next week"
          onClick={() => {
            stopLivingScorePlayback();
            setWeekOffset((n) => n + 1);
          }}
        >
          Next week
        </Button>
      </div>

      {!hasAny ? (
        <div className="space-y-4 rounded-3xl border border-dashed border-[var(--line)] px-5 py-8">
          <p className="text-[var(--ink-muted)]">
            Your bars will appear as you finish notes and rests. Nothing here is
            a streak or a score.
          </p>
          <Button
            onClick={() => dispatch({ type: "SET_VIEW", view: "capture" })}
          >
            Compose today&apos;s rhythm
          </Button>
        </div>
      ) : null}

      <details className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4">
        <summary className="cursor-pointer font-medium text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
          How this is written
        </summary>
        <ul className="mt-4 space-y-3 text-sm text-[var(--ink-muted)]">
          {LIVING_SCORE_RULES.map((rule) => (
            <li key={rule.id}>
              <span className="font-medium text-[var(--ink)]">{rule.title}.</span>{" "}
              {rule.body}
            </li>
          ))}
        </ul>
      </details>

      <div className="grid gap-3 sm:grid-cols-2">
        {slots.map((slot) => (
          <LivingScoreBarView
            key={slot.date}
            bar={slot.bar}
            label={slot.label}
            selected={slot.date === selectedDate}
            compact
            onSelect={() => {
              dispatch({ type: "SET_SCORE_FOCUS", date: slot.date });
              setWeekOffset(0);
            }}
          />
        ))}
      </div>

      {selectedSlot ? (
        <div className="space-y-4 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-5">
          <div>
            <p className="text-sm uppercase tracking-[0.16em] text-[var(--ink-muted)]">
              Selected day · {selectedSlot.label}
            </p>
            {selectedSlot.bar ? (
              <>
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]">
                  {selectedSlot.bar.title}
                </h2>
                {selectedSlot.bar.rhythmIds.length > 1 ? (
                  <p className="mt-1 text-sm text-[var(--ink-muted)]">
                    {selectedSlot.bar.rhythmIds.length} compositions this day.
                  </p>
                ) : null}
                <p className="mt-2 leading-relaxed text-[var(--ink-muted)]">
                  {selectedSlot.bar.summary}
                </p>
              </>
            ) : (
              <p className="mt-2 text-[var(--ink-muted)]">
                No rhythm on this day — an empty bar in the week.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              disabled={!selectedSlot.bar || selectedSlot.bar.events.length === 0}
              aria-label="Play selected day"
              onClick={() => {
                if (selectedSlot.bar) playLivingScoreBar(selectedSlot.bar);
              }}
            >
              Play this day
            </Button>
            <Button
              variant="secondary"
              disabled={!slots.some((s) => s.bar && s.bar.events.length > 0)}
              aria-label="Play visible week"
              onClick={() => {
                playLivingScoreBars(
                  slots.flatMap((s) => (s.bar ? [s.bar] : [])),
                );
              }}
            >
              Play this week
            </Button>
            {playing ? (
              <Button
                variant="ghost"
                aria-label="Stop playback"
                onClick={() => stopLivingScorePlayback()}
              >
                Stop
              </Button>
            ) : null}
          </div>
          <p className="text-sm text-[var(--ink-faint)]" aria-live="polite">
            {playing ? "Playing…" : "Playback is always under your control."}
          </p>
        </div>
      ) : null}

      {state.data.activeRhythm ? (
        <div className="rounded-3xl border border-dashed border-[var(--line)] px-5 py-4">
          <p className="text-sm text-[var(--ink-muted)]">Today so far</p>
          <div className="mt-3">
            <LivingScoreBarView
              bar={generateLivingScoreBar(state.data.activeRhythm)}
              label={formatDateKey(new Date())}
            />
          </div>
        </div>
      ) : null}
    </section>
  );
}
