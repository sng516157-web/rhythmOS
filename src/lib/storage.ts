import {
  STORAGE_KEY,
  STORAGE_VERSION,
  type FocusHorizon,
  type Project,
  type RhythmOSLocalState,
  type ThemeSetting,
} from "./types";
import { activeFocus, MAX_PROJECTS, todayDateKey } from "./projects";
import { MAX_TEXT_CHARS } from "./schema";

export type StorageLoadResult =
  | { ok: true; state: RhythmOSLocalState }
  | { ok: false; reason: "missing" | "malformed"; raw?: string };

export function createEmptyState(): RhythmOSLocalState {
  return {
    version: STORAGE_VERSION,
    profile: {
      hasSeenWelcome: false,
      hasSeenFounderLetter: false,
      hasSeenScoreDemo: false,
      rememberedPreferences: [],
      projects: [],
    },
    rhythmHistory: [],
    reflections: [],
    aiCorrections: [],
    settings: {
      motionEnabled: true,
      theme: "system",
    },
  };
}

function isTheme(value: unknown): value is ThemeSetting {
  return value === "light" || value === "dark" || value === "system";
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function coerceProjects(value: unknown): Project[] {
  if (!Array.isArray(value)) return [];
  const out: Project[] = [];
  for (const item of value) {
    if (!isObject(item)) continue;
    if (typeof item.id !== "string" || !item.id.trim()) continue;
    if (typeof item.name !== "string" || !item.name.trim()) continue;
    out.push({ id: item.id.trim(), name: item.name.trim().slice(0, 80) });
    if (out.length >= MAX_PROJECTS) break;
  }
  return out;
}

function coerceFocus(
  value: unknown,
  projects: Project[],
): FocusHorizon | undefined {
  if (!isObject(value)) return undefined;
  if (typeof value.projectId !== "string") return undefined;
  if (typeof value.startedOn !== "string") return undefined;
  if (typeof value.endsOn !== "string") return undefined;
  return activeFocus(
    {
      projectId: value.projectId,
      startedOn: value.startedOn,
      endsOn: value.endsOn,
    },
    projects,
    todayDateKey(),
  );
}

/** Soft structural check — accept v1–v4, always normalize to current version. */
export function coerceLocalState(value: unknown): RhythmOSLocalState | null {
  if (!isObject(value)) return null;
  const version = value.version;
  if (version !== 1 && version !== 2 && version !== 3 && version !== 4) {
    return null;
  }
  if (!isObject(value.profile) || !isObject(value.settings)) return null;
  if (!Array.isArray(value.rhythmHistory)) return null;
  if (!Array.isArray(value.reflections)) return null;
  if (!Array.isArray(value.aiCorrections)) return null;
  if (typeof value.settings.motionEnabled !== "boolean") return null;
  if (!isTheme(value.settings.theme)) return null;

  const projects = coerceProjects(value.profile.projects);
  const focus = coerceFocus(value.profile.focus, projects);

  return {
    version: STORAGE_VERSION,
    profile: {
      hasSeenWelcome: Boolean(value.profile.hasSeenWelcome),
      // Existing saves without this field skip the new popup once.
      hasSeenFounderLetter:
        typeof value.profile.hasSeenFounderLetter === "boolean"
          ? value.profile.hasSeenFounderLetter
          : true,
      // Existing users skip the one-time score demo.
      hasSeenScoreDemo:
        typeof value.profile.hasSeenScoreDemo === "boolean"
          ? value.profile.hasSeenScoreDemo
          : true,
      initialContext:
        typeof value.profile.initialContext === "string"
          ? value.profile.initialContext
          : undefined,
      rememberedPreferences: Array.isArray(value.profile.rememberedPreferences)
        ? value.profile.rememberedPreferences.filter(
            (item): item is string => typeof item === "string",
          )
        : [],
      projects,
      focus,
      waitlistJoinedAt:
        typeof value.profile.waitlistJoinedAt === "string" &&
        value.profile.waitlistJoinedAt.trim()
          ? value.profile.waitlistJoinedAt
          : undefined,
    },
    activeRhythm: isObject(value.activeRhythm)
      ? (value.activeRhythm as RhythmOSLocalState["activeRhythm"])
      : undefined,
    rhythmHistory: value.rhythmHistory as RhythmOSLocalState["rhythmHistory"],
    reflections: value.reflections as RhythmOSLocalState["reflections"],
    aiCorrections: value.aiCorrections as RhythmOSLocalState["aiCorrections"],
    lookBack: coerceLookBack(value.lookBack),
    settings: {
      motionEnabled: value.settings.motionEnabled,
      theme: value.settings.theme,
    },
  } satisfies RhythmOSLocalState;
}

function coerceLookBack(
  value: unknown,
): RhythmOSLocalState["lookBack"] {
  if (!isObject(value)) return undefined;
  if (typeof value.fingerprint !== "string") return undefined;
  if (typeof value.generatedAt !== "string") return undefined;
  // New shape
  if (typeof value.summary === "string" && value.summary.trim()) {
    return {
      fingerprint: value.fingerprint,
      generatedAt: value.generatedAt,
      summary: value.summary.trim(),
      forDate:
        typeof value.forDate === "string" && value.forDate
          ? value.forDate
          : value.generatedAt.slice(0, 10),
    };
  }
  // Legacy multi-period cache — drop it; UI will regenerate for previous composition.
  return undefined;
}

export function serializeState(state: RhythmOSLocalState): string {
  return JSON.stringify(state);
}

export function deserializeState(raw: string): RhythmOSLocalState | null {
  try {
    return coerceLocalState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function loadState(): StorageLoadResult {
  if (typeof window === "undefined") {
    return { ok: true, state: createEmptyState() };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw == null) {
      return { ok: false, reason: "missing" };
    }
    const state = deserializeState(raw);
    if (!state) {
      return { ok: false, reason: "malformed", raw };
    }
    return { ok: true, state };
  } catch {
    return { ok: false, reason: "malformed" };
  }
}

export function saveState(state: RhythmOSLocalState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, serializeState(state));
}

export function eraseState(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
  eraseUiDrafts();
}

const UI_DRAFTS_KEY = "rhythmos-ui-drafts-v1";

export type UiDrafts = {
  draftInput: string;
  adjustmentDraft: string;
};

export function loadUiDrafts(): UiDrafts {
  if (typeof window === "undefined") {
    return { draftInput: "", adjustmentDraft: "" };
  }
  try {
    const raw = window.localStorage.getItem(UI_DRAFTS_KEY);
    if (!raw) return { draftInput: "", adjustmentDraft: "" };
    const parsed = JSON.parse(raw) as Partial<UiDrafts>;
    return {
      draftInput:
        typeof parsed.draftInput === "string"
          ? parsed.draftInput.slice(0, MAX_TEXT_CHARS)
          : "",
      adjustmentDraft:
        typeof parsed.adjustmentDraft === "string"
          ? parsed.adjustmentDraft.slice(0, MAX_TEXT_CHARS)
          : "",
    };
  } catch {
    return { draftInput: "", adjustmentDraft: "" };
  }
}

export function saveUiDrafts(drafts: UiDrafts): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    UI_DRAFTS_KEY,
    JSON.stringify({
      draftInput: drafts.draftInput.slice(0, MAX_TEXT_CHARS),
      adjustmentDraft: drafts.adjustmentDraft.slice(0, MAX_TEXT_CHARS),
    }),
  );
}

export function eraseUiDrafts(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(UI_DRAFTS_KEY);
}
