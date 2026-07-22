"use client";

import { useEffect, useId, useRef, useState } from "react";
import VexFlow, {
  Dot,
  Formatter,
  Renderer,
  Stave,
  StaveNote,
  Voice,
  type Tickable,
} from "vexflow";
import type { LivingScoreBar as BarModel, LivingScoreEvent } from "@/lib/living-score";
import { accessibleBarSummary } from "@/lib/living-score";
import {
  beatsToNoteValue,
  keyForStaffLane,
  projectMotifColor,
  vexDuration,
} from "@/lib/living-score-notation";

type Props = {
  bar: BarModel | null;
  selected?: boolean;
  playingEventId?: string | null;
  compact?: boolean;
  label?: string;
  onSelect?: () => void;
};

let fontsReady: Promise<void> | null = null;

function ensureFonts(): Promise<void> {
  fontsReady ??= VexFlow.loadFonts("Bravura", "Academico").then(() => {
    VexFlow.setFonts("Bravura", "Academico");
  });
  return fontsReady;
}

const EMPTY_EVENTS: LivingScoreEvent[] = [];

function cssVar(el: Element, name: string, fallback: string): string {
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  return v || fallback;
}

function buildTickables(
  events: LivingScoreEvent[],
  ink: string,
  muted: string,
  accent: string,
  playingEventId: string | null,
): Tickable[] {
  return events.map((event) => {
    const value = beatsToNoteValue(event.duration);
    // Carried notes read as open (half+) so they feel unfinished
    const carriedOpen =
      !!event.carriedIntoNextBar && value.base !== "w" && value.base !== "h";
    const noteValue = carriedOpen ? { base: "h" as const, dots: 0 as const } : value;
    const duration = vexDuration(noteValue, event.isRest);
    const key = event.isRest ? "b/4" : keyForStaffLane(event.staffLane);
    const note = new StaveNote({
      keys: [key],
      duration,
    });
    if (noteValue.dots > 0) Dot.buildAndAttach([note]);

    const playing = playingEventId === event.id;
    const motif =
      !playing && !event.isRest
        ? projectMotifColor(event.projectId)
        : undefined;
    const base = playing ? accent : event.isRest ? muted : (motif ?? ink);
    // Later same-day compositions read slightly softer on the shared bar.
    const opacity = (event.phraseIndex ?? 0) > 0 && !playing ? 0.82 : 1;
    const color =
      opacity < 1
        ? `color-mix(in srgb, ${base} ${Math.round(opacity * 100)}%, transparent)`
        : base;
    note.setStyle({
      fillStyle: color,
      strokeStyle: color,
    });
    return note;
  });
}

function VexStaff({
  events,
  playingEventId,
}: {
  events: LivingScoreEvent[];
  playingEventId: string | null;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  const renderKey = useId();

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 40) setWidth(Math.floor(w));
    });
    ro.observe(host);
    setWidth(Math.floor(host.clientWidth) || 320);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;

    void ensureFonts().then(() => {
      if (cancelled || !hostRef.current) return;
      const el = hostRef.current;
      el.innerHTML = "";

      const ink = cssVar(el, "--ink", "#1f2420");
      const muted = cssVar(el, "--ink-muted", "#5c635c");
      const accent = cssVar(el, "--accent", "#5f6f4f");
      const line = cssVar(el, "--line", "#d5d8d0");

      const height = 110;
      const renderer = new Renderer(el, Renderer.Backends.SVG);
      renderer.resize(width, height);
      const context = renderer.getContext();
      context.setFillStyle(ink);
      context.setStrokeStyle(line);

      const staveWidth = Math.max(width - 16, 120);
      const stave = new Stave(8, 8, staveWidth);
      stave.addClef("treble");
      if (events.length > 0) stave.addTimeSignature("4/4");
      stave.setStyle({ strokeStyle: line, fillStyle: ink });
      stave.setContext(context).draw();

      if (events.length === 0) return;

      const tickables = buildTickables(
        events,
        ink,
        muted,
        accent,
        playingEventId,
      );
      const voice = new Voice({ numBeats: 4, beatValue: 4 }).setStrict(false);
      voice.addTickables(tickables);

      const formatWidth = Math.max(staveWidth - 70, 80);
      new Formatter().joinVoices([voice]).format([voice], formatWidth);
      voice.draw(context, stave);

      // Theme staff lines / glyphs to ink without fighting VexFlow's defaults
      const svg = el.querySelector("svg");
      if (svg) {
        svg.setAttribute("width", "100%");
        svg.setAttribute("height", "100%");
        svg.style.display = "block";
      }
    });

    return () => {
      cancelled = true;
    };
  }, [events, playingEventId, width, renderKey]);

  return (
    <div
      ref={hostRef}
      className="score-vex min-h-[7rem] w-full overflow-x-auto"
      aria-hidden
    />
  );
}

export function LivingScoreBarView({
  bar,
  selected = false,
  playingEventId = null,
  label,
  onSelect,
}: Props) {
  const summary = bar
    ? accessibleBarSummary(bar.events)
    : "No rhythm for this day.";
  const className = [
    "score-bar relative w-full overflow-hidden rounded-2xl border px-3 py-3 text-left transition-colors",
    selected
      ? "border-[var(--accent)] bg-[var(--surface)]"
      : "border-[var(--line)] bg-[var(--surface)]/70",
    onSelect ? "cursor-pointer hover:border-[var(--accent)]/50" : "",
  ].join(" ");

  const content = (
    <>
      {label ? (
        <span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">
          {label}
        </span>
      ) : null}
      <VexStaff
        events={bar?.events ?? EMPTY_EVENTS}
        playingEventId={playingEventId}
      />
      <span className="sr-only">{summary}</span>
    </>
  );

  if (onSelect) {
    return (
      <button
        type="button"
        className={className}
        aria-pressed={selected}
        aria-label={label ? `${label}. ${summary}` : summary}
        onClick={onSelect}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={className} role="img" aria-label={summary}>
      {content}
    </div>
  );
}
