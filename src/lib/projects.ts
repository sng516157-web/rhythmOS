import { formatDateKey } from "./living-score";
import type { FocusHorizon, Project } from "./types";

export const MAX_PROJECTS = 12;
export const DEFAULT_FOCUS_DAYS = 14;

export function addDaysDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y!, (m ?? 1) - 1, d ?? 1);
  dt.setDate(dt.getDate() + days);
  return formatDateKey(dt);
}

export function todayDateKey(now = new Date()): string {
  return formatDateKey(now);
}

/** Device-local clock fields for AI compose (remaining-day awareness). */
export function formatLocalClock(now = new Date()): {
  localDateKey: string;
  localTime: string;
  localWeekday: string;
} {
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  return {
    localDateKey: todayDateKey(now),
    localTime: `${h}:${m}`,
    localWeekday: new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(
      now,
    ),
  };
}

/** Drop focus if past endsOn or project missing. */
export function activeFocus(
  focus: FocusHorizon | undefined,
  projects: Project[],
  today = todayDateKey(),
): FocusHorizon | undefined {
  if (!focus) return undefined;
  if (!projects.some((p) => p.id === focus.projectId)) return undefined;
  if (focus.endsOn < today) return undefined;
  return focus;
}

export function projectName(
  projects: Project[],
  projectId: string | undefined,
  snapshot?: string,
): string | undefined {
  const frozen = snapshot?.trim();
  if (frozen) return frozen;
  if (!projectId) return undefined;
  return projects.find((p) => p.id === projectId)?.name;
}

export function formatFocusEndLabel(endsOn: string): string {
  const [y, m, d] = endsOn.split("-").map(Number);
  const dt = new Date(y!, (m ?? 1) - 1, d ?? 1);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(dt);
}

/** Strip unknown / rest projectIds after model output. */
export function sanitizeNoteProjectId(
  type: "note" | "rest",
  projectId: string | undefined,
  knownIds: Set<string>,
): string | undefined {
  if (type === "rest" || !projectId) return undefined;
  return knownIds.has(projectId) ? projectId : undefined;
}
