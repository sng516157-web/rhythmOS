"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRhythm } from "@/context/rhythm-context";
import {
  buildPreviousCompositionEntries,
  formatCompositionLookBackLabel,
  lookBackFingerprint,
} from "@/lib/lookback";
import { localDateKey } from "@/lib/living-score";
import { Button } from "./ui/button";

export function LookBackSection() {
  const { state, dispatch } = useRhythm();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);
  const autoKeyRef = useRef<string | null>(null);

  const entries = useMemo(
    () =>
      buildPreviousCompositionEntries(
        state.data.rhythmHistory,
        state.data.reflections,
      ),
    [state.data.rhythmHistory, state.data.reflections],
  );

  const subject = entries[0];
  const forDate = subject ? localDateKey(subject.createdAt) : "";
  const fingerprint = useMemo(
    () => lookBackFingerprint(entries),
    [entries],
  );
  const hasData = entries.length > 0;
  const cached = state.data.lookBack;
  const cacheFresh = Boolean(
    cached &&
      cached.fingerprint === fingerprint &&
      cached.forDate === forDate,
  );
  const summary = cacheFresh ? cached?.summary : undefined;
  const dateLabel = subject
    ? formatCompositionLookBackLabel(subject.createdAt)
    : "";
  const headerLabel = subject?.rhythmTitle?.trim() || dateLabel;

  const runLookBack = useCallback(
    async (force: boolean) => {
      if (!hasData) return;
      if (!force && cacheFresh) return;

      const id = ++requestRef.current;
      setLoading(true);
      setError(null);

      try {
        const res = await fetch("/api/rhythm/lookback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ entries }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          summary?: string;
          message?: string;
        };
        if (id !== requestRef.current) return;
        if (!res.ok || !json.summary?.trim()) {
          setError(
            json.message ??
              "Could not compose a look back. Your history is still here.",
          );
          return;
        }
        dispatch({
          type: "SAVE_LOOKBACK",
          fingerprint,
          summary: json.summary.trim(),
          forDate,
        });
      } catch {
        if (id !== requestRef.current) return;
        setError("Could not compose a look back. Try again when you are ready.");
      } finally {
        if (id === requestRef.current) setLoading(false);
      }
    },
    [cacheFresh, dispatch, entries, fingerprint, forDate, hasData],
  );

  useEffect(() => {
    if (!hasData || cacheFresh) return;
    if (autoKeyRef.current === fingerprint) return;
    autoKeyRef.current = fingerprint;
    const timer = window.setTimeout(() => {
      void runLookBack(false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [cacheFresh, fingerprint, hasData, runLookBack]);

  if (!hasData) {
    return (
      <aside className="mt-10 rounded-3xl border border-dashed border-[var(--line)] bg-[var(--surface)]/60 px-5 py-6">
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--ink-muted)]">
          Looking back
        </p>
        <p className="mt-3 leading-relaxed text-[var(--ink-muted)]">
          After you finish a rhythm, a short note about your previous
          composition will appear here — just enough to remember what moved.
        </p>
      </aside>
    );
  }

  return (
    <aside className="mt-10 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            Looking back · {headerLabel}
          </p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            A short read on your previous composition
            {dateLabel && headerLabel !== dateLabel ? ` · ${dateLabel}` : ""}.
          </p>
        </div>
        <Button
          variant="ghost"
          className="px-3 py-2"
          disabled={loading}
          onClick={() => void runLookBack(true)}
        >
          Refresh
        </Button>
      </div>

      {loading && !summary ? (
        <p className="text-[var(--ink-muted)]" aria-live="polite">
          Composing a look back…
        </p>
      ) : null}

      {error ? (
        <p className="text-[var(--ink-muted)]" role="alert">
          {error}
        </p>
      ) : null}

      {summary ? (
        <p className="leading-relaxed text-[var(--ink)]">{summary}</p>
      ) : null}
    </aside>
  );
}
