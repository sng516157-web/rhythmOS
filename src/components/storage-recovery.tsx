"use client";

import { useRhythm } from "@/context/rhythm-context";
import { Button } from "./ui/button";

export function StorageRecovery() {
  const { dispatch } = useRhythm();

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-5 px-6 py-16">
      <p className="text-sm uppercase tracking-[0.2em] text-[var(--ink-muted)]">
        RhythmOS
      </p>
      <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
        Local data could not be read
      </h1>
      <p className="text-[var(--ink-muted)] leading-relaxed">
        Stored rhythm data looks malformed. You can reset local storage and start
        fresh. Nothing is synced to a server account — clearing only affects this
        browser.
      </p>
      <Button onClick={() => dispatch({ type: "RECOVERY_RESET" })}>
        Reset local data
      </Button>
    </main>
  );
}
