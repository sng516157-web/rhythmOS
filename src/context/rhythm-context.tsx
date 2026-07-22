"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from "react";
import {
  addNote,
  addRestAfterCurrent,
  beginRhythm,
  carryNote,
  completeNote,
  endRhythm,
  generationToDraft,
  mergeRecomposeRemaining,
  newId,
  removeNote,
  reorderNote,
  skipNote,
  updateNote,
  viewAfterGeneratingFail,
} from "@/lib/rhythm";
import type { RhythmGeneration } from "@/lib/types";
import {
  createEmptyState,
  eraseState,
  eraseUiDrafts,
  loadState,
  loadUiDrafts,
  saveState,
  saveUiDrafts,
} from "@/lib/storage";
import {
  activeFocus,
  addDaysDateKey,
  DEFAULT_FOCUS_DAYS,
  formatLocalClock,
  MAX_PROJECTS,
  todayDateKey,
} from "@/lib/projects";
import type {
  AppView,
  DailyRhythm,
  NoteRole,
  Reflection,
  RhythmOSLocalState,
  ThemeSetting,
} from "@/lib/types";

type UiState = {
  hydrated: boolean;
  recovery: "malformed" | null;
  data: RhythmOSLocalState;
  view: AppView;
  aiError: string | null;
  isGenerating: boolean;
  generatingMode: "generate" | "adjust" | "recompose_remaining" | null;
  draftInput: string;
  adjustmentDraft: string;
  scoreFocusDate: string | null;
  founderLetterOpen: boolean;
  /** When true, score-demo returns to settings instead of capture. */
  scoreDemoReplay: boolean;
  /** Suggest reshape remaining after interrupt signals. */
  suggestReshape: boolean;
};

type Action =
  | {
      type: "HYDRATE";
      data: RhythmOSLocalState;
      view: AppView;
      draftInput?: string;
      adjustmentDraft?: string;
    }
  | { type: "RECOVERY_MALFORMED" }
  | { type: "RECOVERY_RESET" }
  | { type: "SET_VIEW"; view: AppView }
  | { type: "SET_SCORE_FOCUS"; date: string | null }
  | { type: "OPEN_LIVING_SCORE"; date?: string }
  | { type: "SET_DRAFT_INPUT"; value: string }
  | { type: "SET_ADJUSTMENT_DRAFT"; value: string }
  | { type: "SET_THEME"; theme: ThemeSetting }
  | { type: "SET_MOTION"; enabled: boolean }
  | { type: "MARK_WAITLIST_JOINED" }
  | { type: "WELCOME_DONE" }
  | { type: "SCORE_DEMO_DONE"; replay?: boolean }
  | { type: "OPEN_FOUNDER_LETTER" }
  | { type: "CLOSE_FOUNDER_LETTER" }
  | { type: "DISMISS_FOUNDER_LETTER" }
  | { type: "OPEN_SCORE_DEMO_REPLAY" }
  | {
      type: "GENERATING_START";
      mode: "generate" | "adjust" | "recompose_remaining";
    }
  | {
      type: "GENERATING_FAIL";
      message: string;
      mode?: "generate" | "adjust" | "recompose_remaining";
    }
  | {
      type: "GENERATING_SUCCESS";
      generation: RhythmGeneration;
      sourceInput: string;
      mode: "generate" | "adjust" | "recompose_remaining";
      correctionText?: string;
    }
  | { type: "BEGIN" }
  | { type: "COMPLETE_NOTE" }
  | { type: "CARRY_NOTE" }
  | { type: "SKIP_NOTE" }
  | { type: "ADD_REST" }
  | { type: "END_DAY" }
  | { type: "DISMISS_RESHAPE" }
  | { type: "SAVE_REFLECTION"; answers: Omit<Reflection, "id" | "createdAt" | "rhythmId">; skipped: boolean }
  | {
      type: "UPDATE_NOTE";
      noteId: string;
      patch: {
        title?: string;
        description?: string;
        type?: "note" | "rest";
        intention?: string;
        role?: NoteRole | "";
      };
    }
  | { type: "ADD_NOTE"; noteType: "note" | "rest" }
  | { type: "REMOVE_NOTE"; noteId: string }
  | { type: "REORDER_NOTE"; noteId: string; direction: "up" | "down" }
  | { type: "CLEAR_AI_ERROR" }
  | { type: "SAVE_LOOKBACK"; fingerprint: string; summary: string; forDate: string }
  | { type: "ADD_PROJECT"; name: string }
  | { type: "RENAME_PROJECT"; id: string; name: string }
  | { type: "REMOVE_PROJECT"; id: string }
  | { type: "SET_FOCUS"; projectId: string; endsOn?: string }
  | { type: "CLEAR_FOCUS" }
  | { type: "ERASE_ALL" };

function clearExpiredFocus(data: RhythmOSLocalState): RhythmOSLocalState {
  const focus = activeFocus(
    data.profile.focus,
    data.profile.projects,
    todayDateKey(),
  );
  if (focus === data.profile.focus) return data;
  return {
    ...data,
    profile: { ...data.profile, focus },
  };
}

function resolveInitialView(data: RhythmOSLocalState): AppView {
  const rhythm = data.activeRhythm;
  if (rhythm?.status === "active") return "execute";
  if (rhythm?.status === "draft") return "review";
  if (rhythm?.status === "completed" || rhythm?.status === "ended") {
    return "reflect";
  }
  if (!data.profile.hasSeenWelcome) return "welcome";
  return "capture";
}

function archiveIfTerminal(data: RhythmOSLocalState): RhythmOSLocalState {
  const rhythm = data.activeRhythm;
  if (!rhythm) return data;
  if (rhythm.status !== "completed" && rhythm.status !== "ended") return data;
  // Keep on active until reflection finishes; history push happens on reflection save/skip
  return data;
}

function pushToHistory(data: RhythmOSLocalState, rhythm: DailyRhythm): RhythmOSLocalState {
  const withoutDup = data.rhythmHistory.filter((r) => r.id !== rhythm.id);
  return {
    ...data,
    activeRhythm: undefined,
    rhythmHistory: [rhythm, ...withoutDup].slice(0, 30),
  };
}

function reducer(state: UiState, action: Action): UiState {
  switch (action.type) {
    case "HYDRATE":
      return {
        ...state,
        hydrated: true,
        recovery: null,
        data: clearExpiredFocus(action.data),
        view: action.view,
        draftInput: action.draftInput ?? "",
        adjustmentDraft: action.adjustmentDraft ?? "",
        generatingMode: null,
        founderLetterOpen: false,
        scoreDemoReplay: false,
        suggestReshape: false,
      };
    case "RECOVERY_MALFORMED":
      return { ...state, hydrated: true, recovery: "malformed" };
    case "RECOVERY_RESET": {
      eraseUiDrafts();
      const data = createEmptyState();
      return {
        hydrated: true,
        recovery: null,
        data,
        view: "welcome",
        aiError: null,
        isGenerating: false,
        generatingMode: null,
        draftInput: "",
        adjustmentDraft: "",
        scoreFocusDate: null,
        founderLetterOpen: false,
        scoreDemoReplay: false,
        suggestReshape: false,
      };
    }
    case "SET_VIEW":
      return {
        ...state,
        view: action.view,
        aiError: null,
        data:
          action.view === "capture"
            ? clearExpiredFocus(state.data)
            : state.data,
      };
    case "SET_SCORE_FOCUS":
      return { ...state, scoreFocusDate: action.date };
    case "OPEN_LIVING_SCORE":
      return {
        ...state,
        view: "living-score",
        scoreFocusDate: action.date ?? state.scoreFocusDate,
        aiError: null,
      };
    case "SET_DRAFT_INPUT":
      return { ...state, draftInput: action.value };
    case "SET_ADJUSTMENT_DRAFT":
      return { ...state, adjustmentDraft: action.value };
    case "SET_THEME":
      return {
        ...state,
        data: {
          ...state.data,
          settings: { ...state.data.settings, theme: action.theme },
        },
      };
    case "SET_MOTION":
      return {
        ...state,
        data: {
          ...state.data,
          settings: { ...state.data.settings, motionEnabled: action.enabled },
        },
      };
    case "MARK_WAITLIST_JOINED":
      return {
        ...state,
        data: {
          ...state.data,
          profile: {
            ...state.data.profile,
            waitlistJoinedAt:
              state.data.profile.waitlistJoinedAt ?? new Date().toISOString(),
          },
        },
      };
    case "WELCOME_DONE": {
      const seenDemo = state.data.profile.hasSeenScoreDemo;
      return {
        ...state,
        view: seenDemo ? "capture" : "score-demo",
        scoreDemoReplay: false,
        data: clearExpiredFocus({
          ...state.data,
          profile: { ...state.data.profile, hasSeenWelcome: true },
        }),
      };
    }
    case "SCORE_DEMO_DONE": {
      const replay = action.replay ?? state.scoreDemoReplay;
      return {
        ...state,
        view: replay ? "settings" : "capture",
        scoreDemoReplay: false,
        data: {
          ...state.data,
          profile: { ...state.data.profile, hasSeenScoreDemo: true },
        },
      };
    }
    case "OPEN_SCORE_DEMO_REPLAY":
      return {
        ...state,
        view: "score-demo",
        scoreDemoReplay: true,
        aiError: null,
      };
    case "OPEN_FOUNDER_LETTER":
      return { ...state, founderLetterOpen: true };
    case "CLOSE_FOUNDER_LETTER":
    case "DISMISS_FOUNDER_LETTER":
      return {
        ...state,
        founderLetterOpen: false,
        data: {
          ...state.data,
          profile: { ...state.data.profile, hasSeenFounderLetter: true },
        },
      };
    case "GENERATING_START":
      return {
        ...state,
        view: "generating",
        isGenerating: true,
        generatingMode: action.mode,
        aiError: null,
      };
    case "GENERATING_FAIL": {
      const mode = action.mode ?? state.generatingMode;
      return {
        ...state,
        isGenerating: false,
        generatingMode: null,
        view: viewAfterGeneratingFail(mode, Boolean(state.data.activeRhythm)),
        aiError: action.message,
      };
    }
    case "GENERATING_SUCCESS": {
      const correctionText = action.correctionText?.trim();
      const aiCorrections = correctionText
        ? [
            {
              id: newId(),
              createdAt: new Date().toISOString(),
              text: correctionText,
            },
            ...state.data.aiCorrections,
          ].slice(0, 20)
        : state.data.aiCorrections;

      if (action.mode === "recompose_remaining" && state.data.activeRhythm) {
        const merged = mergeRecomposeRemaining(
          state.data.activeRhythm,
          action.generation,
          state.data.profile.projects,
        );
        return {
          ...state,
          isGenerating: false,
          generatingMode: null,
          aiError: null,
          suggestReshape: false,
          view: "execute",
          adjustmentDraft: "",
          data: {
            ...state.data,
            activeRhythm: merged,
            aiCorrections,
          },
        };
      }

      const existingId =
        action.mode === "adjust" ? state.data.activeRhythm?.id : undefined;
      const draft = generationToDraft(
        action.generation,
        action.sourceInput,
        existingId,
        state.data.profile.projects,
      );
      return {
        ...state,
        isGenerating: false,
        generatingMode: null,
        aiError: null,
        view: "review",
        draftInput: action.mode === "generate" ? "" : state.draftInput,
        adjustmentDraft: "",
        data: {
          ...state.data,
          profile: {
            ...state.data.profile,
            initialContext: undefined,
            hasSeenWelcome: true,
          },
          activeRhythm: draft,
          aiCorrections,
        },
      };
    }
    case "BEGIN": {
      if (!state.data.activeRhythm) return state;
      return {
        ...state,
        view: "execute",
        data: {
          ...state.data,
          activeRhythm: beginRhythm(state.data.activeRhythm),
        },
      };
    }
    case "COMPLETE_NOTE": {
      if (!state.data.activeRhythm) return state;
      const prev = state.data.activeRhythm;
      const next = completeNote(prev);
      const finished = prev.notes.find((n) => n.status === "current");
      const long =
        finished?.durationMinutes != null && finished.durationMinutes >= 90;
      const hasUpcoming = next.notes.some((n) => n.status === "upcoming");
      return {
        ...state,
        view: next.status === "completed" ? "reflect" : "execute",
        suggestReshape:
          next.status !== "completed" && long && hasUpcoming
            ? true
            : state.suggestReshape,
        data: archiveIfTerminal({ ...state.data, activeRhythm: next }),
      };
    }
    case "CARRY_NOTE": {
      if (!state.data.activeRhythm) return state;
      const next = carryNote(state.data.activeRhythm);
      const hasUpcoming = next.notes.some((n) => n.status === "upcoming");
      return {
        ...state,
        view: next.status === "ended" ? "reflect" : "execute",
        suggestReshape:
          next.status !== "ended" && hasUpcoming ? true : state.suggestReshape,
        data: { ...state.data, activeRhythm: next },
      };
    }
    case "SKIP_NOTE": {
      if (!state.data.activeRhythm) return state;
      const next = skipNote(state.data.activeRhythm);
      const hasUpcoming = next.notes.some((n) => n.status === "upcoming");
      return {
        ...state,
        view: next.status === "ended" ? "reflect" : "execute",
        suggestReshape:
          next.status !== "ended" && hasUpcoming ? true : state.suggestReshape,
        data: { ...state.data, activeRhythm: next },
      };
    }
    case "ADD_REST": {
      if (!state.data.activeRhythm) return state;
      return {
        ...state,
        data: {
          ...state.data,
          activeRhythm: addRestAfterCurrent(state.data.activeRhythm),
        },
      };
    }
    case "END_DAY": {
      if (!state.data.activeRhythm) return state;
      return {
        ...state,
        view: "reflect",
        suggestReshape: false,
        data: {
          ...state.data,
          activeRhythm: endRhythm(state.data.activeRhythm),
        },
      };
    }
    case "SAVE_REFLECTION": {
      const rhythm = state.data.activeRhythm;
      if (!rhythm) {
        return { ...state, view: "capture" };
      }
      let data = state.data;
      if (!action.skipped) {
        const reflection: Reflection = {
          id: newId(),
          createdAt: new Date().toISOString(),
          rhythmId: rhythm.id,
          ...action.answers,
        };
        data = {
          ...data,
          reflections: [reflection, ...data.reflections].slice(0, 40),
        };
        if (action.answers.remember.trim()) {
          data = {
            ...data,
            profile: {
              ...data.profile,
              rememberedPreferences: [
                action.answers.remember.trim(),
                ...(data.profile.rememberedPreferences ?? []),
              ].slice(0, 10),
            },
          };
        }
      }
      data = pushToHistory(data, rhythm);
      return {
        ...state,
        view: "capture",
        draftInput: "",
        data: {
          ...data,
          profile: {
            ...data.profile,
            initialContext: undefined,
          },
        },
      };
    }
    case "UPDATE_NOTE": {
      if (!state.data.activeRhythm) return state;
      const { role, ...rest } = action.patch;
      const patch =
        role === ""
          ? { ...rest, role: undefined }
          : role === undefined
            ? rest
            : { ...rest, role };
      return {
        ...state,
        data: {
          ...state.data,
          activeRhythm: updateNote(
            state.data.activeRhythm,
            action.noteId,
            patch,
          ),
        },
      };
    }
    case "ADD_NOTE": {
      if (!state.data.activeRhythm) return state;
      return {
        ...state,
        data: {
          ...state.data,
          activeRhythm: addNote(state.data.activeRhythm, action.noteType),
        },
      };
    }
    case "REMOVE_NOTE": {
      if (!state.data.activeRhythm) return state;
      return {
        ...state,
        data: {
          ...state.data,
          activeRhythm: removeNote(state.data.activeRhythm, action.noteId),
        },
      };
    }
    case "REORDER_NOTE": {
      if (!state.data.activeRhythm) return state;
      return {
        ...state,
        data: {
          ...state.data,
          activeRhythm: reorderNote(
            state.data.activeRhythm,
            action.noteId,
            action.direction,
          ),
        },
      };
    }
    case "CLEAR_AI_ERROR":
      return { ...state, aiError: null };
    case "SAVE_LOOKBACK":
      return {
        ...state,
        data: {
          ...state.data,
          lookBack: {
            fingerprint: action.fingerprint,
            generatedAt: new Date().toISOString(),
            summary: action.summary,
            forDate: action.forDate,
          },
        },
      };
    case "DISMISS_RESHAPE":
      return { ...state, suggestReshape: false };
    case "ADD_PROJECT": {
      const name = action.name.trim().slice(0, 80);
      if (!name) return state;
      if (state.data.profile.projects.length >= MAX_PROJECTS) return state;
      return {
        ...state,
        data: {
          ...state.data,
          profile: {
            ...state.data.profile,
            projects: [
              ...state.data.profile.projects,
              { id: newId(), name },
            ],
          },
        },
      };
    }
    case "RENAME_PROJECT": {
      const name = action.name.trim().slice(0, 80);
      if (!name) return state;
      const active = state.data.activeRhythm;
      return {
        ...state,
        data: {
          ...state.data,
          profile: {
            ...state.data.profile,
            projects: state.data.profile.projects.map((p) =>
              p.id === action.id ? { ...p, name } : p,
            ),
          },
          activeRhythm: active
            ? {
                ...active,
                notes: active.notes.map((n) =>
                  n.projectId === action.id ? { ...n, projectName: name } : n,
                ),
              }
            : active,
        },
      };
    }
    case "REMOVE_PROJECT": {
      const removedName = state.data.profile.projects.find(
        (p) => p.id === action.id,
      )?.name;
      const projects = state.data.profile.projects.filter(
        (p) => p.id !== action.id,
      );
      const focus =
        state.data.profile.focus?.projectId === action.id
          ? undefined
          : state.data.profile.focus;
      const stripDraft = (rhythm: DailyRhythm | undefined) =>
        rhythm && rhythm.status === "draft"
          ? {
              ...rhythm,
              notes: rhythm.notes.map((n) =>
                n.projectId === action.id
                  ? {
                      ...n,
                      projectId: undefined,
                      projectName: n.projectName ?? removedName,
                    }
                  : n,
              ),
            }
          : rhythm;
      return {
        ...state,
        data: {
          ...state.data,
          profile: { ...state.data.profile, projects, focus },
          activeRhythm: stripDraft(state.data.activeRhythm),
        },
      };
    }
    case "SET_FOCUS": {
      if (!state.data.profile.projects.some((p) => p.id === action.projectId)) {
        return state;
      }
      const today = todayDateKey();
      const endsOn =
        action.endsOn && action.endsOn >= today
          ? action.endsOn
          : addDaysDateKey(today, DEFAULT_FOCUS_DAYS);
      const existing = state.data.profile.focus;
      const startedOn =
        existing?.projectId === action.projectId ? existing.startedOn : today;
      return {
        ...state,
        data: {
          ...state.data,
          profile: {
            ...state.data.profile,
            focus: {
              projectId: action.projectId,
              startedOn,
              endsOn,
            },
          },
        },
      };
    }
    case "CLEAR_FOCUS":
      return {
        ...state,
        data: {
          ...state.data,
          profile: { ...state.data.profile, focus: undefined },
        },
      };
    case "ERASE_ALL": {
      eraseState();
      const data = createEmptyState();
      return {
        hydrated: true,
        recovery: null,
        data,
        view: "welcome",
        aiError: null,
        isGenerating: false,
        generatingMode: null,
        draftInput: "",
        adjustmentDraft: "",
        scoreFocusDate: null,
        founderLetterOpen: false,
        scoreDemoReplay: false,
        suggestReshape: false,
      };
    }
    default:
      return state;
  }
}

type RhythmContextValue = {
  state: UiState;
  dispatch: Dispatch<Action>;
  generateRhythm: (sourceInput: string) => Promise<void>;
  adjustRhythm: (adjustmentRequest: string) => Promise<void>;
  recomposeRemaining: (request?: string) => Promise<void>;
  regenerate: () => Promise<void>;
};

const RhythmContext = createContext<RhythmContextValue | null>(null);

async function postGenerate(body: unknown): Promise<
  | { ok: true; rhythm: RhythmGeneration }
  | { ok: false; message: string }
> {
  const res = await fetch("/api/rhythm/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as {
    rhythm?: RhythmGeneration;
    message?: string;
  };
  if (!res.ok || !json.rhythm) {
    return {
      ok: false,
      message:
        json.message ??
        "Could not generate a rhythm. Your words are still here — try again.",
    };
  }
  return { ok: true, rhythm: json.rhythm };
}

function buildContextPayload(data: RhythmOSLocalState) {
  const focus = activeFocus(
    data.profile.focus,
    data.profile.projects,
    todayDateKey(),
  );
  const focusProject = focus
    ? data.profile.projects.find((p) => p.id === focus.projectId)
    : undefined;

  return {
    recentReflections: data.reflections.slice(0, 3).map((r) => ({
      createdAt: r.createdAt,
      movedForward: r.movedForward,
      feltWrong: r.feltWrong,
      remember: r.remember,
    })),
    corrections: [
      ...(data.profile.rememberedPreferences ?? []),
      ...data.aiCorrections.map((c) => c.text),
    ].slice(0, 8),
    projects: data.profile.projects.map((p) => ({ id: p.id, name: p.name })),
    focus:
      focus && focusProject
        ? {
            projectId: focus.projectId,
            name: focusProject.name,
            endsOn: focus.endsOn,
          }
        : undefined,
    ...formatLocalClock(),
  };
}

export function RhythmProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {
    hydrated: false,
    recovery: null,
    data: createEmptyState(),
    view: "welcome",
    aiError: null,
    isGenerating: false,
    generatingMode: null,
    draftInput: "",
    adjustmentDraft: "",
    scoreFocusDate: null,
    founderLetterOpen: false,
    scoreDemoReplay: false,
    suggestReshape: false,
  });

  useEffect(() => {
    const drafts = loadUiDrafts();
    const result = loadState();
    if (result.ok) {
      dispatch({
        type: "HYDRATE",
        data: result.state,
        view: resolveInitialView(result.state),
        draftInput: drafts.draftInput,
        adjustmentDraft: drafts.adjustmentDraft,
      });
      return;
    }
    if (result.reason === "malformed") {
      dispatch({ type: "RECOVERY_MALFORMED" });
      return;
    }
    const empty = createEmptyState();
    dispatch({
      type: "HYDRATE",
      data: empty,
      view: "welcome",
      draftInput: drafts.draftInput,
      adjustmentDraft: drafts.adjustmentDraft,
    });
  }, []);

  useEffect(() => {
    if (!state.hydrated || state.recovery) return;
    saveState(state.data);
  }, [state.data, state.hydrated, state.recovery]);

  useEffect(() => {
    if (!state.hydrated || state.recovery) return;
    saveUiDrafts({
      draftInput: state.draftInput,
      adjustmentDraft: state.adjustmentDraft,
    });
  }, [
    state.draftInput,
    state.adjustmentDraft,
    state.hydrated,
    state.recovery,
  ]);

  useEffect(() => {
    if (!state.hydrated) return;
    const root = document.documentElement;
    const theme = state.data.settings.theme;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = theme === "dark" || (theme === "system" && prefersDark);
    root.classList.toggle("dark", dark);
    root.dataset.motion = state.data.settings.motionEnabled ? "on" : "off";
  }, [state.data.settings.theme, state.data.settings.motionEnabled, state.hydrated]);

  const generateRhythm = useCallback(async (sourceInput: string) => {
    dispatch({ type: "SET_DRAFT_INPUT", value: sourceInput });
    dispatch({ type: "GENERATING_START", mode: "generate" });
    const ctx = buildContextPayload(state.data);
    const result = await postGenerate({
      mode: "generate",
      sourceInput,
      ...ctx,
    });
    if (!result.ok) {
      dispatch({
        type: "GENERATING_FAIL",
        mode: "generate",
        message: result.message,
      });
      return;
    }
    dispatch({
      type: "GENERATING_SUCCESS",
      generation: result.rhythm,
      sourceInput,
      mode: "generate",
    });
  }, [state.data]);

  const adjustRhythm = useCallback(async (adjustmentRequest: string) => {
    const rhythm = state.data.activeRhythm;
    const sourceInput =
      rhythm?.sourceInput || state.data.profile.initialContext || "";
    if (!rhythm || !sourceInput.trim()) {
      dispatch({
        type: "GENERATING_FAIL",
        mode: "adjust",
        message: "Nothing to adjust yet. Compose a rhythm first.",
      });
      return;
    }

    dispatch({ type: "SET_ADJUSTMENT_DRAFT", value: adjustmentRequest });
    dispatch({ type: "GENERATING_START", mode: "adjust" });
    const ctx = buildContextPayload(state.data);
    const result = await postGenerate({
      mode: "adjust",
      sourceInput,
      adjustmentRequest,
      currentRhythm: {
        title: rhythm.title,
        summary: rhythm.summary,
        assumptions: rhythm.assumptions,
        notes: rhythm.notes.map((n) => ({
          id: n.id,
          type: n.type,
          title: n.title,
          description: n.description,
          intention: n.intention,
          role: n.role,
          projectId: n.projectId,
          status: n.status,
        })),
      },
      ...ctx,
    });

    if (!result.ok) {
      dispatch({
        type: "GENERATING_FAIL",
        mode: "adjust",
        message: result.message,
      });
      return;
    }

    dispatch({
      type: "GENERATING_SUCCESS",
      generation: result.rhythm,
      sourceInput,
      mode: "adjust",
      correctionText: adjustmentRequest.trim(),
    });
  }, [state.data]);

  const recomposeRemaining = useCallback(
    async (request = "Reshape what’s left for the rest of today.") => {
      const rhythm = state.data.activeRhythm;
      const sourceInput =
        rhythm?.sourceInput || state.data.profile.initialContext || "";
      if (!rhythm || rhythm.status !== "active" || !sourceInput.trim()) {
        dispatch({
          type: "GENERATING_FAIL",
          mode: "recompose_remaining",
          message: "Nothing left to reshape.",
        });
        return;
      }

      const frozenNoteIds = rhythm.notes
        .filter(
          (n) =>
            n.status === "completed" ||
            n.status === "carried" ||
            n.status === "skipped",
        )
        .map((n) => n.id);

      dispatch({ type: "GENERATING_START", mode: "recompose_remaining" });
      const ctx = buildContextPayload(state.data);
      const result = await postGenerate({
        mode: "recompose_remaining",
        sourceInput,
        adjustmentRequest: request,
        frozenNoteIds,
        currentRhythm: {
          title: rhythm.title,
          summary: rhythm.summary,
          assumptions: rhythm.assumptions,
          notes: rhythm.notes.map((n) => ({
            id: n.id,
            type: n.type,
            title: n.title,
            description: n.description,
            intention: n.intention,
            role: n.role,
            projectId: n.projectId,
            status: n.status,
          })),
        },
        ...ctx,
      });

      if (!result.ok) {
        dispatch({
          type: "GENERATING_FAIL",
          mode: "recompose_remaining",
          message: result.message,
        });
        return;
      }

      dispatch({
        type: "GENERATING_SUCCESS",
        generation: result.rhythm,
        sourceInput,
        mode: "recompose_remaining",
        correctionText: request.trim(),
      });
    },
    [state.data],
  );

  const regenerate = useCallback(async () => {
    const source =
      state.draftInput ||
      state.data.activeRhythm?.sourceInput ||
      state.data.profile.initialContext ||
      "";
    if (!source.trim()) {
      dispatch({ type: "SET_VIEW", view: "capture" });
      return;
    }
    await generateRhythm(source);
  }, [
    generateRhythm,
    state.draftInput,
    state.data.activeRhythm?.sourceInput,
    state.data.profile.initialContext,
  ]);

  const value = useMemo(
    () => ({
      state,
      dispatch,
      generateRhythm,
      adjustRhythm,
      recomposeRemaining,
      regenerate,
    }),
    [state, generateRhythm, adjustRhythm, recomposeRemaining, regenerate],
  );

  return (
    <RhythmContext.Provider value={value}>{children}</RhythmContext.Provider>
  );
}

export function useRhythm() {
  const ctx = useContext(RhythmContext);
  if (!ctx) throw new Error("useRhythm must be used within RhythmProvider");
  return ctx;
}
