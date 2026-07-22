import type { DailyRhythm, RhythmNoteState } from "./types";

export const LIVING_SCORE_MAPPING_VERSION = 7;

/** User-facing mapping rules for progressive disclosure. */
export const LIVING_SCORE_RULES = [
  {
    id: "completed",
    title: "Finished notes become tones",
    body: "A completed note appears on the staff — not as a grade, as shape.",
  },
  {
    id: "rest",
    title: "Rests are space",
    body: "Protected pauses show as rests. Quiet days are legitimate bars.",
  },
  {
    id: "carried",
    title: "Carried work is held",
    body: "What you move forward stays open in the phrase — unfinished, not failed.",
  },
  {
    id: "duration",
    title: "Attention length shapes duration",
    body: "Longer attention tends to last longer in the bar.",
  },
  {
    id: "phrase",
    title: "Pitch moves gently through a phrase",
    body: "Between rests, tones arch softly. Pitch is not a score.",
  },
  {
    id: "project",
    title: "Color marks a thread",
    body: "Project tints are decorative identity, not importance.",
  },
  {
    id: "open",
    title: "Only what finished enters the music",
    body: "Upcoming and current notes wait outside the bar.",
  },
] as const;

/** C major pentatonic (Hz): C4 E4 G4 A4 C5 — calm consonant set */
export const PENTATONIC_HZ = [261.63, 329.63, 392.0, 440.0, 523.25] as const;

/** Same degrees as VexFlow treble keys */
export const PENTATONIC_KEYS = ["c/4", "e/4", "g/4", "a/4", "c/5"] as const;

/** Staff lanes bottom→top matching the scale (0 = lowest line area). */
export const STAFF_LANES = PENTATONIC_HZ.length;

export type LivingScoreSourceType =
  | "completed-note"
  | "rest"
  | "carried-note";

export type LivingScoreEvent = {
  id: string;
  sourceNoteId?: string;
  sourceType: LivingScoreSourceType;
  order: number;
  pitch?: number;
  /** 0 = low … 4 = high on the staff */
  staffLane?: number;
  duration: number;
  isRest: boolean;
  carriedIntoNextBar?: boolean;
  /** Soft thread identity for decorative staff tint (never a score). */
  projectId?: string;
  /** Which composition within the day (0 = first); later phrases render softer. */
  phraseIndex?: number;
};

export type LivingScoreBar = {
  id: string;
  rhythmId: string;
  /** All compositions merged into this day bar (oldest → newest). */
  rhythmIds: string[];
  date: string;
  title: string;
  events: LivingScoreEvent[];
  summary: string;
  mappingVersion: number;
};

export type WeekDaySlot = {
  date: string;
  label: string;
  bar: LivingScoreBar | null;
};

export function localDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function clampLane(n: number): number {
  return Math.max(0, Math.min(STAFF_LANES - 1, n));
}

type SourceEvent = {
  note: RhythmNoteState;
  sourceType: LivingScoreSourceType;
};

function collectSourceEvents(rhythm: DailyRhythm): SourceEvent[] {
  const out: SourceEvent[] = [];
  for (const note of rhythm.notes) {
    if (
      note.status === "skipped" ||
      note.status === "upcoming" ||
      note.status === "current"
    ) {
      continue;
    }
    if (note.status === "carried") {
      out.push({ note, sourceType: "carried-note" });
      continue;
    }
    if (note.status === "completed") {
      out.push({
        note,
        sourceType: note.type === "rest" ? "rest" : "completed-note",
      });
    }
  }
  return out;
}

/** Minutes between two completion (or day-anchor) timestamps. */
export function gapMinutes(
  completedAt: string | undefined,
  previousAt: string | undefined,
  fallback = 45,
): number {
  if (!completedAt || !previousAt) return fallback;
  const ms = Date.parse(completedAt) - Date.parse(previousAt);
  if (!Number.isFinite(ms) || ms <= 0) return fallback;
  return Math.min(ms / 60_000, 8 * 60);
}

/** Local hour as fractional 0–24 from an ISO stamp. */
export function localHour(iso: string | undefined): number | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.getHours() + d.getMinutes() / 60;
}

/** 0–1 from title bulk (words + length) — proxy for task weight. */
export function titleWeight(title: string): number {
  const words = title.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(1, (words / 8) * 0.55 + Math.min(title.length, 48) / 96);
}

/**
 * Duration in beats from time spent on the note/rest.
 * ~45 min → ~1 beat; short gaps quicker; long deep-work stretches hang longer.
 */
export function durationFromGap(
  minutes: number,
  kind: "note" | "rest" | "carried",
): number {
  const t = Math.sqrt(Math.max(minutes, 5) / 45);
  let beats = 0.5 + t * 0.95;
  if (kind === "rest") beats *= 1.15;
  if (kind === "carried") beats = Math.max(beats, 2);
  beats = Math.min(3.25, Math.max(0.5, beats));
  return Math.round(beats * 4) / 4;
}

/**
 * Target staff lane from when it happened + how heavy the title reads.
 * Morning → lower; evening → higher; heavier titles lean up one lane.
 * Used as phrase *center*, not per-note greedy target.
 */
export function targetLaneFromMetrics(
  hour: number | null,
  weight: number,
): number {
  const fromHour =
    hour == null
      ? 2
      : clampLane(Math.round(((Math.min(22, Math.max(6, hour)) - 6) / 16) * 4));
  const bump = weight > 0.55 ? 1 : weight < 0.22 ? -1 : 0;
  return clampLane(fromHour + bump);
}

/** Keep contour coherent: step at most ±maxStep lanes toward the target. */
export function stepToward(from: number, target: number, maxStep = 2): number {
  const delta = target - from;
  if (delta === 0) return from;
  const step = Math.sign(delta) * Math.min(maxStep, Math.abs(delta));
  return clampLane(from + step);
}

/** Prefer tonic C (0) or mid G (2), whichever is closer. */
export function nearestHome(lane: number): number {
  return Math.abs(lane - 0) <= Math.abs(lane - 2) ? 0 : 2;
}

/**
 * Gentle arch on the pentatonic for a phrase of length N.
 * N=1 → center; N=2 → center then settle home; N≥3 → rise mid, settle home.
 */
export function phraseArch(n: number, center: number): number[] {
  if (n <= 0) return [];
  if (n === 1) return [clampLane(center)];
  if (n === 2) {
    const a = clampLane(center);
    return [a, stepToward(a, nearestHome(a), 1)];
  }
  const start = clampLane(center - 1);
  const peak = clampLane(center + 1);
  const end = nearestHome(center);
  const lanes: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    if (t <= 0.5) {
      const u = t * 2;
      lanes.push(clampLane(Math.round(start + (peak - start) * u)));
    } else {
      const u = (t - 0.5) * 2;
      lanes.push(clampLane(Math.round(peak + (end - peak) * u)));
    }
  }
  return lanes;
}

type PitchedPhraseMember = {
  src: SourceEvent;
  minutes: number;
};

function resolveMinutes(
  src: SourceEvent,
  previousAt: string | undefined,
): number {
  return (
    src.note.durationMinutes ??
    gapMinutes(
      src.note.completedAt,
      previousAt,
      40 + titleWeight(src.note.title) * 50,
    )
  );
}

/**
 * Bias a planned arch with duration metrics, cadences, and anti-drone.
 * Neighbor steps stay ≤1 normally; ≤2 on a large minute jump.
 */
export function realizePhraseLanes(
  planned: number[],
  members: PitchedPhraseMember[],
  bridgeFrom: number | null,
): number[] {
  const n = planned.length;
  const out: number[] = [];
  let prev: number | null = bridgeFrom;

  for (let i = 0; i < n; i++) {
    let lane = planned[i]!;
    const mins = members[i]!.minutes;
    const prevMins = i > 0 ? members[i - 1]!.minutes : mins;
    const maxStep =
      prev != null && Math.abs(mins - prevMins) >= 45 ? 2 : 1;

    if (prev != null && mins >= 60) {
      // long hold: ease gently toward plan
      lane = stepToward(prev, lane, 1);
    } else if (prev != null) {
      lane = stepToward(prev, lane, maxStep);
    }

    if (i === n - 1) {
      lane = stepToward(lane, nearestHome(lane), 1);
    }

    // Anti-drone: unless a long hold asks to stay, avoid repeating lane
    if (prev != null && lane === prev && mins < 60) {
      const prefer = i === 0 ? 1 : -1;
      let nudged = clampLane(prev + prefer);
      if (nudged === prev) nudged = clampLane(prev - prefer);
      lane = nudged;
    }

    out.push(lane);
    prev = lane;
  }
  return out;
}

/**
 * Map ordered RhythmOS events → Living Score melody (v5).
 *
 * Phrases = pitched runs between rests. Each phrase gets a planned arch
 * around a center from time-of-day + title; durations bias the walk;
 * phrase/day ends cadence toward home. Durations still from durationMinutes
 * (else completion gaps); first note of a phrase breathes +0.25 beat.
 */
export function mapSourcesToMelody(
  sources: SourceEvent[],
  dayAnchorIso?: string,
): LivingScoreEvent[] {
  const events: LivingScoreEvent[] = [];
  let order = 0;
  let previousAt = dayAnchorIso;
  let bridgeFrom: number | null = null;

  // Walk sources, batching pitched notes into phrases.
  let i = 0;
  while (i < sources.length) {
    const src = sources[i]!;

    if (src.sourceType === "rest") {
      const minutes = resolveMinutes(src, previousAt);
      events.push({
        id: `e-${src.note.id}`,
        sourceNoteId: src.note.id,
        sourceType: "rest",
        order: order++,
        duration: durationFromGap(minutes, "rest"),
        isRest: true,
      });
      if (src.note.completedAt) previousAt = src.note.completedAt;
      i += 1;
      continue;
    }

    const members: PitchedPhraseMember[] = [];
    while (i < sources.length && sources[i]!.sourceType !== "rest") {
      const pitched = sources[i]!;
      const minutes = resolveMinutes(pitched, previousAt);
      members.push({ src: pitched, minutes });
      if (pitched.note.completedAt) previousAt = pitched.note.completedAt;
      i += 1;
    }

    const hours = members.map((m) => localHour(m.src.note.completedAt));
    const firstHour = hours.find((h) => h != null) ?? null;
    const avgWeight =
      members.reduce((s, m) => s + titleWeight(m.src.note.title), 0) /
      members.length;
    const center = targetLaneFromMetrics(firstHour, avgWeight);
    const planned = phraseArch(members.length, center);
    const lanes = realizePhraseLanes(planned, members, bridgeFrom);

    for (let j = 0; j < members.length; j++) {
      const { src: member, minutes } = members[j]!;
      const lane = lanes[j]!;
      const kind = member.sourceType === "carried-note" ? "carried" : "note";
      let duration = durationFromGap(minutes, kind);
      if (j === 0) {
        duration = Math.min(3.25, Math.round((duration + 0.25) * 4) / 4);
      }
      events.push({
        id: `e-${member.note.id}`,
        sourceNoteId: member.note.id,
        sourceType: member.sourceType,
        order: order++,
        staffLane: lane,
        pitch: PENTATONIC_HZ[lane],
        duration,
        isRest: false,
        carriedIntoNextBar: member.sourceType === "carried-note",
        projectId: member.note.projectId,
      });
    }

    bridgeFrom = lanes[lanes.length - 1] ?? bridgeFrom;
  }

  return events;
}

export function describeBar(events: LivingScoreEvent[]): string {
  const notes = events.filter((e) => e.sourceType === "completed-note").length;
  const rests = events.filter((e) => e.sourceType === "rest").length;
  const carried = events.filter((e) => e.sourceType === "carried-note").length;

  if (events.length === 0) {
    return "This day has no completed notes or rests yet — an open bar, waiting.";
  }
  if (notes === 0 && rests > 0 && carried === 0) {
    return rests === 1
      ? "A quiet bar made only of space to recover."
      : `A quiet bar shaped by ${rests} rests — space before the next movement.`;
  }
  if (notes === 1 && rests === 0 && carried === 0) {
    return "A quiet bar with one focused note.";
  }
  if (notes === 1 && rests > 0 && carried === 0) {
    return "A quiet bar with one focused note, followed by space to recover.";
  }
  if (carried > 0 && notes + rests === 0) {
    return carried === 1
      ? "One note carried forward — a phrase that continues into another day."
      : `${carried} notes carried forward into another day.`;
  }
  if (carried > 0) {
    const parts: string[] = [];
    if (notes > 0) {
      parts.push(
        notes === 1 ? "one completed note" : `${notes} completed notes`,
      );
    }
    if (rests > 0) {
      parts.push(rests === 1 ? "one rest" : `${rests} rests`);
    }
    parts.push(
      carried === 1
        ? "one note carried into tomorrow"
        : `${carried} notes carried into tomorrow`,
    );
    return `Today moved with ${parts.join(", ")}.`;
  }
  if (notes >= 2 && rests === 0) {
    return `Today moved in ${notes} short phrases.`;
  }
  return `A sparse and steady rhythm with ${notes} point${notes === 1 ? "" : "s"} of movement${rests > 0 ? ` and ${rests} rest${rests === 1 ? "" : "s"}` : ""}.`;
}

export function accessibleBarSummary(events: LivingScoreEvent[]): string {
  const notes = events.filter((e) => e.sourceType === "completed-note").length;
  const rests = events.filter((e) => e.sourceType === "rest").length;
  const carried = events.filter((e) => e.sourceType === "carried-note").length;
  const parts: string[] = [];
  if (notes)
    parts.push(`${notes} completed note${notes === 1 ? "" : "s"}`);
  if (rests) parts.push(`${rests} rest${rests === 1 ? "" : "s"}`);
  if (carried)
    parts.push(`${carried} note${carried === 1 ? "" : "s"} carried forward`);
  if (parts.length === 0) return "No completed events yet.";
  return parts.join(", ") + ".";
}

export function generateLivingScoreBar(rhythm: DailyRhythm): LivingScoreBar {
  return generateLivingScoreBarForDay([rhythm]);
}

const DAY_TITLE_MAX = 80;

/** Merge one or more same-day compositions into a single bar. */
export function generateLivingScoreBarForDay(
  rhythms: DailyRhythm[],
): LivingScoreBar {
  const sorted = [...rhythms].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
  );
  if (sorted.length === 0) {
    throw new Error("generateLivingScoreBarForDay requires at least one rhythm");
  }

  const events: LivingScoreEvent[] = [];
  let order = 0;
  for (let pi = 0; pi < sorted.length; pi++) {
    const rhythm = sorted[pi]!;
    const mapped = mapSourcesToMelody(
      collectSourceEvents(rhythm),
      rhythm.createdAt,
    );
    if (pi > 0 && events.length > 0 && mapped.length > 0) {
      events.push({
        id: `phrase-break-${sorted[pi - 1]!.id}-${rhythm.id}`,
        sourceType: "rest",
        order: order++,
        duration: 0.5,
        isRest: true,
        phraseIndex: pi,
      });
    }
    for (const e of mapped) {
      events.push({
        ...e,
        id: `${rhythm.id}-${e.id}`,
        order: order++,
        phraseIndex: pi,
      });
    }
  }

  const newest = sorted[sorted.length - 1]!;
  const titles = sorted.map((r) => r.title.trim()).filter(Boolean);
  let title = titles.join(" · ");
  if (title.length > DAY_TITLE_MAX) {
    title = `${title.slice(0, DAY_TITLE_MAX - 1)}…`;
  }

  let summary = describeBar(events);
  if (sorted.length > 1) {
    summary = `${sorted.length} compositions this day. ${summary}`;
  }

  return {
    id: newest.id,
    rhythmId: newest.id,
    rhythmIds: sorted.map((r) => r.id),
    date: localDateKey(newest.createdAt),
    title: title || newest.title,
    events,
    summary,
    mappingVersion: LIVING_SCORE_MAPPING_VERSION,
  };
}

export function weekStartMonday(anchor: Date): Date {
  const d = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  const day = d.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + offset);
  return d;
}

export function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function buildWeekSlots(
  rhythms: DailyRhythm[],
  weekAnchor: Date,
): WeekDaySlot[] {
  const start = weekStartMonday(weekAnchor);
  const byDate = new Map<string, DailyRhythm[]>();

  const sorted = [...rhythms].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
  );
  for (const rhythm of sorted) {
    const key = localDateKey(rhythm.createdAt);
    const list = byDate.get(key);
    if (list) list.push(rhythm);
    else byDate.set(key, [rhythm]);
  }

  const slots: WeekDaySlot[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const key = formatDateKey(day);
    const dayRhythms = byDate.get(key) ?? null;
    const label = new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(day);
    slots.push({
      date: key,
      label,
      bar: dayRhythms ? generateLivingScoreBarForDay(dayRhythms) : null,
    });
  }
  return slots;
}

export function shiftWeek(anchor: Date, deltaWeeks: number): Date {
  const d = weekStartMonday(anchor);
  d.setDate(d.getDate() + deltaWeeks * 7);
  return d;
}
