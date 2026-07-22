"use client";

import { useRhythm } from "@/context/rhythm-context";

export function GeneratingScreen() {
  const { state } = useRhythm();
  const draft = state.draftInput.trim();

  return (
    <section
      className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-4 px-2 text-center"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="flow-pulse h-16 w-16 rounded-full border border-[var(--line)] bg-[var(--surface)]" />
      <h1 className="font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]">
        Composing a rhythm…
      </h1>
      <p className="text-[var(--ink-muted)]">
        Listening for what matters and shaping a sequence you can move through.
      </p>
      {draft ? (
        <p className="mt-2 max-h-32 w-full overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-left text-sm text-[var(--ink-muted)]">
          {draft}
        </p>
      ) : null}
    </section>
  );
}
