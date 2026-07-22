"use client";

import Link from "next/link";
import { useRhythm } from "@/context/rhythm-context";
import { Button } from "../ui/button";
import { WaitlistForm } from "../waitlist-form";

export function WelcomeScreen() {
  const { dispatch } = useRhythm();

  return (
    <section className="relative mx-auto flex min-h-[70dvh] max-w-2xl flex-col justify-center gap-8 px-2 py-10">
      <p className="text-sm uppercase tracking-[0.22em] text-[var(--ink-muted)]">
        RhythmOS
      </p>
      <h1 className="font-[family-name:var(--font-display)] text-4xl leading-tight text-[var(--ink)] sm:text-5xl">
        You do not need to schedule every part of your life.
      </h1>
      <p className="max-w-xl text-lg leading-relaxed text-[var(--ink-muted)]">
        Tell RhythmOS what matters, and compose a rhythm you can move through —
        one note at a time, with room to rest.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <Button onClick={() => dispatch({ type: "WELCOME_DONE" })}>Begin</Button>
        <button
          type="button"
          className="text-sm text-[var(--ink-muted)] underline-offset-4 hover:text-[var(--ink)] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          onClick={() => dispatch({ type: "OPEN_FOUNDER_LETTER" })}
        >
          Why RhythmOS
        </button>
        <Link
          href="/manifesto"
          className="text-sm text-[var(--ink-muted)] underline-offset-4 hover:text-[var(--ink)] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          Manifesto
        </Link>
      </div>
      <WaitlistForm
        source="welcome"
        className="max-w-md border-t border-[var(--line)] pt-6"
      />
    </section>
  );
}
