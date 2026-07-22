"use client";

import { useEffect, useState } from "react";
import { playRhythmOsTimerChime, unlockAudio } from "@/lib/play-complete-note";
import { Button } from "./ui/button";

const PRESETS_MIN = [5, 15, 25, 45] as const;

function formatClock(ms: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ms));
}

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Wall-clock deadline; kept module-scoped so React purity lint stays happy. */
function deadlineAfterMinutes(minutes: number): number | null {
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) return null;
  return Date.now() + minutes * 60_000;
}

export function NoteTimer() {
  const [customMinutes, setCustomMinutes] = useState("25");
  const [previewMs, setPreviewMs] = useState<number | null>(null);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const [ringing, setRinging] = useState(false);

  useEffect(() => {
    if (endsAt == null) return;

    const tick = () => {
      const left = endsAt - Date.now();
      if (left <= 0) {
        setRemainingMs(0);
        setEndsAt(null);
        setRinging(true);
        playRhythmOsTimerChime();
        return;
      }
      setRemainingMs(left);
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [endsAt]);

  const running = endsAt != null;

  return (
    <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-medium text-[var(--ink)]">Timer</p>
        <p className="text-sm text-[var(--ink-muted)]">
          Optional — does not move the rhythm
        </p>
      </div>

      {running && endsAt != null ? (
        <div className="mt-4 space-y-3 text-center" aria-live="polite">
          <p className="font-[family-name:var(--font-display)] text-4xl tabular-nums text-[var(--ink)]">
            {formatRemaining(remainingMs)}
          </p>
          <p className="text-sm text-[var(--ink-muted)]">
            Rings at {formatClock(endsAt)}
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              setEndsAt(null);
              setRemainingMs(0);
            }}
          >
            Cancel timer
          </Button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {ringing ? (
            <p className="text-sm text-[var(--accent)]" role="status">
              Time&apos;s up — that was the RhythmOS chime.
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {PRESETS_MIN.map((m) => (
              <Button
                key={m}
                variant="secondary"
                className="px-4 py-2"
                onClick={() => {
                  const end = deadlineAfterMinutes(m);
                  if (end == null) return;
                  unlockAudio();
                  setRinging(false);
                  setCustomMinutes(String(m));
                  setPreviewMs(end);
                  setEndsAt(end);
                  setRemainingMs(m * 60_000);
                }}
              >
                {m} min
              </Button>
            ))}
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1.5 text-sm text-[var(--ink-muted)]">
              Minutes
              <input
                type="number"
                min={1}
                max={1440}
                inputMode="numeric"
                value={customMinutes}
                onChange={(e) => {
                  const value = e.target.value;
                  setCustomMinutes(value);
                  setPreviewMs(
                    deadlineAfterMinutes(Number.parseInt(value, 10)),
                  );
                }}
                className="w-24 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              />
            </label>
            <Button
              onClick={() => {
                const mins = Number.parseInt(customMinutes, 10);
                const end = deadlineAfterMinutes(mins);
                if (end == null) return;
                unlockAudio();
                setRinging(false);
                setPreviewMs(end);
                setEndsAt(end);
                setRemainingMs(mins * 60_000);
              }}
            >
              Start
            </Button>
          </div>

          {previewMs != null ? (
            <p className="text-sm text-[var(--ink-muted)]">
              Will ring at about {formatClock(previewMs)}
            </p>
          ) : (
            <p className="text-sm text-[var(--ink-faint)]">
              Enter at least 1 minute to see the end time.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
