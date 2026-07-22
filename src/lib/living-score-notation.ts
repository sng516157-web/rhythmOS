import { PENTATONIC_KEYS } from "./living-score";

export type NoteValue = {
  base: "8" | "q" | "h" | "w";
  dots: 0 | 1;
};

/** Muted decorative accents — identity only, not performance. */
export const PROJECT_MOTIF_COLORS = [
  "#6b7c5e",
  "#5a6f8a",
  "#8a6f5a",
  "#5e7a7a",
  "#7a5e6e",
] as const;

/** Stable projectId → palette slot; unlabeled notes stay theme ink. */
export function projectMotifColor(
  projectId: string | undefined,
): (typeof PROJECT_MOTIF_COLORS)[number] | undefined {
  if (!projectId) return undefined;
  let h = 0;
  for (let i = 0; i < projectId.length; i++) {
    h = (h * 31 + projectId.charCodeAt(i)) >>> 0;
  }
  return PROJECT_MOTIF_COLORS[h % PROJECT_MOTIF_COLORS.length];
}

/** Quantize Living Score beats → standard note/rest values. */
export function beatsToNoteValue(beats: number): NoteValue {
  if (beats < 0.7) return { base: "8", dots: 0 };
  if (beats < 0.95) return { base: "8", dots: 1 };
  if (beats < 1.3) return { base: "q", dots: 0 };
  if (beats < 1.8) return { base: "q", dots: 1 };
  if (beats < 2.6) return { base: "h", dots: 0 };
  if (beats < 3.5) return { base: "h", dots: 1 };
  return { base: "w", dots: 0 };
}

export function keyForStaffLane(lane: number | undefined): string {
  const i = Math.max(0, Math.min(PENTATONIC_KEYS.length - 1, lane ?? 2));
  return PENTATONIC_KEYS[i]!;
}

/** VexFlow duration string (append r for rests). */
export function vexDuration(value: NoteValue, isRest: boolean): string {
  return isRest ? `${value.base}r` : value.base;
}
