"use client";

import { useEffect, useState } from "react";
import { useRhythm } from "@/context/rhythm-context";
import { Button } from "../ui/button";

const STEPS = [
  {
    title: "A finished note becomes a tone",
    body: "When you complete something, it appears on today’s bar — not as a grade, as a shape.",
    glyph: "♪",
  },
  {
    title: "A rest is space",
    body: "Protected pauses show as rests. Quiet days are legitimate bars.",
    glyph: "𝄽",
  },
  {
    title: "Carried work is held",
    body: "What you move forward stays in the phrase — unfinished, not failed.",
    glyph: "𝄐",
  },
] as const;

export function ScoreDemoScreen({ replay = false }: { replay?: boolean }) {
  const { dispatch, state } = useRhythm();
  const motion = state.data.settings.motionEnabled;
  const [step, setStep] = useState(0);
  const current = STEPS[step]!;

  useEffect(() => {
    if (!motion) return;
    const id = window.setInterval(() => {
      setStep((s) => (s + 1) % STEPS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [motion]);

  const finish = () => {
    dispatch({ type: "SCORE_DEMO_DONE", replay });
  };

  return (
    <section className="mx-auto flex min-h-[70dvh] max-w-lg flex-col justify-center gap-8 px-2 py-10">
      <header className="space-y-2">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--ink-muted)]">
          Living Score
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)] sm:text-4xl">
          How a day becomes a bar
        </h1>
        <p className="text-[var(--ink-muted)] leading-relaxed">
          Notes, rests, and carried work shape a small piece of music — not a
          grade. This is a short demonstration — it isn’t saved in your history.
        </p>
      </header>

      <div
        className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-6 py-10 text-center"
        aria-live="polite"
      >
        <p
          className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[var(--line)] text-3xl text-[var(--accent)] ${motion ? "flow-pulse" : ""}`}
          aria-hidden
        >
          {current.glyph}
        </p>
        <h2 className="font-medium text-[var(--ink)]">{current.title}</h2>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">{current.body}</p>
        <ol className="mt-6 flex justify-center gap-2" aria-label="Demo steps">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <button
                type="button"
                aria-label={s.title}
                aria-current={i === step ? "step" : undefined}
                className={`h-2.5 w-2.5 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                  i === step ? "bg-[var(--accent)]" : "bg-[var(--line)]"
                }`}
                onClick={() => setStep(i)}
              />
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={finish}>
          {replay ? "Back to Settings" : "Continue to today"}
        </Button>
        {!replay ? (
          <Button variant="ghost" onClick={finish}>
            Skip
          </Button>
        ) : null}
      </div>
    </section>
  );
}
