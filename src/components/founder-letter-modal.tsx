"use client";

import { useEffect, useRef } from "react";
import { useRhythm } from "@/context/rhythm-context";
import { FounderLetterBody } from "./founder-letter-body";
import { Button } from "./ui/button";

/** On-demand Founder Letter — never blocks first-run. */
export function FounderLetterModal() {
  const { state, dispatch } = useRhythm();
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = state.founderLetterOpen;

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dispatch({ type: "CLOSE_FOUNDER_LETTER" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, dispatch]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[color-mix(in_oklab,var(--ink)_42%,transparent)] p-3 sm:items-center sm:p-6"
      role="presentation"
      onClick={() => dispatch({ type: "CLOSE_FOUNDER_LETTER" })}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="founder-letter-title"
        className="letter-sheet max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-[1.75rem] border border-[var(--line)] bg-[var(--surface)] px-5 py-6 shadow-xl sm:px-8 sm:py-8"
        onClick={(event) => event.stopPropagation()}
      >
        <div id="founder-letter-title" className="sr-only">
          A Letter from the Founder
        </div>
        <FounderLetterBody />
        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            ref={closeRef}
            onClick={() => dispatch({ type: "CLOSE_FOUNDER_LETTER" })}
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
