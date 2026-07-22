import type { DailyRhythm, Reflection } from "./types";

export type LookBackEntry = {
  rhythmTitle: string;
  createdAt: string;
  completedNotes: string[];
  carriedNotes: string[];
  reflection?: {
    movedForward: string;
    feltWrong: string;
    remember: string;
  };
};

function trim(text: string, max: number): string {
  const t = text.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

function toEntry(
  rhythm: DailyRhythm,
  reflection: Reflection | undefined,
): LookBackEntry {
  return {
    rhythmTitle: trim(rhythm.title, 120),
    createdAt: rhythm.createdAt,
    completedNotes: rhythm.notes
      .filter((n) => n.status === "completed" && n.type === "note")
      .map((n) => trim(n.title, 80)),
    carriedNotes: rhythm.notes
      .filter((n) => n.status === "carried")
      .map((n) => trim(n.title, 80)),
    reflection: reflection
      ? {
          movedForward: trim(reflection.movedForward, 400),
          feltWrong: trim(reflection.feltWrong, 400),
          remember: trim(reflection.remember, 400),
        }
      : undefined,
  };
}

/** Newest finished composition in history (by createdAt). */
export function buildPreviousCompositionEntries(
  rhythms: DailyRhythm[],
  reflections: Reflection[],
): LookBackEntry[] {
  const reflectionByRhythm = new Map(
    reflections.map((r) => [r.rhythmId, r] as const),
  );

  let newest: DailyRhythm | undefined;
  let newestTs = -Infinity;
  for (const rhythm of rhythms) {
    const t = Date.parse(rhythm.createdAt);
    if (Number.isNaN(t)) continue;
    if (t > newestTs) {
      newestTs = t;
      newest = rhythm;
    }
  }
  if (!newest) return [];
  return [toEntry(newest, reflectionByRhythm.get(newest.id))];
}

export function lookBackFingerprint(entries: LookBackEntry[]): string {
  return entries
    .map(
      (e) =>
        `${e.createdAt}|${e.rhythmTitle}|${e.completedNotes.join(",")}|${e.carriedNotes.join(",")}|${e.reflection?.movedForward ?? ""}|${e.reflection?.feltWrong ?? ""}|${e.reflection?.remember ?? ""}`,
    )
    .join(";");
}

export function formatCompositionLookBackLabel(createdAt: string): string {
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return createdAt.slice(0, 10);
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

/** Lines from the previous composition's "remember" reflection field. */
export function previousCompositionReminders(
  rhythms: DailyRhythm[],
  reflections: Reflection[],
): string[] {
  const remember = buildPreviousCompositionEntries(rhythms, reflections)[0]
    ?.reflection?.remember?.trim();
  if (!remember) return [];
  return remember
    .split(/\n+/)
    .map((line) => line.replace(/^[-•*]\s+/, "").trim())
    .filter(Boolean);
}
