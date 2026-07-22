import { afterEach, describe, expect, it } from "vitest";
import {
  coerceLocalState,
  createEmptyState,
  deserializeState,
  eraseUiDrafts,
  loadUiDrafts,
  saveUiDrafts,
  serializeState,
} from "./storage";
import { STORAGE_VERSION } from "./types";

function withLocalStorage() {
  const store = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
  Object.defineProperty(globalThis, "window", {
    value: { localStorage },
    configurable: true,
  });
  return store;
}

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

describe("storage", () => {
  it("round-trips a valid state", () => {
    const state = createEmptyState();
    state.profile.hasSeenWelcome = true;
    state.profile.projects.push({ id: "p1", name: "RhythmOS" });
    state.reflections.push({
      id: "r1",
      createdAt: new Date().toISOString(),
      rhythmId: "d1",
      movedForward: "Prototype",
      feltWrong: "Too many notes",
      remember: "Start lighter",
    });
    const again = deserializeState(serializeState(state));
    expect(again?.profile.hasSeenWelcome).toBe(true);
    expect(again?.profile.projects).toEqual([{ id: "p1", name: "RhythmOS" }]);
    expect(again?.reflections).toHaveLength(1);
    expect(again?.reflections[0]?.remember).toBe("Start lighter");
  });

  it("rejects malformed payloads", () => {
    expect(deserializeState("{not json")).toBeNull();
    expect(coerceLocalState({ version: 99 })).toBeNull();
    expect(coerceLocalState({ hello: "world" })).toBeNull();
  });

  it("recovers empty defaults from createEmptyState", () => {
    const empty = createEmptyState();
    expect(empty.version).toBe(STORAGE_VERSION);
    expect(empty.rhythmHistory).toEqual([]);
    expect(empty.profile.projects).toEqual([]);
    expect(empty.settings.theme).toBe("system");
    expect(empty.profile.hasSeenFounderLetter).toBe(false);
    expect(empty.profile.hasSeenScoreDemo).toBe(false);
  });

  it("migrates older saves without hasSeenFounderLetter", () => {
    const legacy = createEmptyState();
    const raw = JSON.parse(serializeState(legacy)) as {
      profile: { hasSeenFounderLetter?: boolean };
    };
    delete raw.profile.hasSeenFounderLetter;
    const migrated = coerceLocalState(raw);
    expect(migrated?.profile.hasSeenFounderLetter).toBe(true);
  });

  it("migrates v1 saves to v2 with empty projects", () => {
    const v1 = {
      version: 1,
      profile: {
        hasSeenWelcome: true,
        hasSeenFounderLetter: true,
        rememberedPreferences: [],
      },
      rhythmHistory: [],
      reflections: [],
      aiCorrections: [],
      settings: { motionEnabled: true, theme: "system" },
    };
    const migrated = coerceLocalState(v1);
    expect(migrated?.version).toBe(STORAGE_VERSION);
    expect(migrated?.profile.projects).toEqual([]);
    expect(migrated?.profile.focus).toBeUndefined();
    expect(migrated?.profile.hasSeenScoreDemo).toBe(true);
  });

  it("migrates v2/v3 saves to v4 and skips score demo for existing users", () => {
    const v2 = {
      version: 2,
      profile: {
        hasSeenWelcome: true,
        hasSeenFounderLetter: true,
        rememberedPreferences: [],
        projects: [{ id: "p1", name: "Old Name" }],
      },
      rhythmHistory: [
        {
          id: "d1",
          createdAt: "2026-01-01T00:00:00.000Z",
          sourceInput: "x",
          title: "Day",
          summary: "s",
          assumptions: [],
          status: "completed",
          notes: [
            {
              id: "n1",
              type: "note",
              title: "Ship",
              projectId: "p1",
              projectName: "Old Name",
              status: "completed",
            },
          ],
        },
      ],
      reflections: [],
      aiCorrections: [],
      settings: { motionEnabled: true, theme: "system" },
    };
    const migrated = coerceLocalState(v2);
    expect(migrated?.version).toBe(4);
    expect(migrated?.profile.hasSeenScoreDemo).toBe(true);
    expect(migrated?.rhythmHistory[0]?.notes[0]?.projectName).toBe("Old Name");
  });

  it("drops expired or orphan focus on load", () => {
    const state = createEmptyState();
    state.profile.projects = [{ id: "p1", name: "A" }];
    state.profile.focus = {
      projectId: "p1",
      startedOn: "2020-01-01",
      endsOn: "2020-01-14",
    };
    const again = coerceLocalState(JSON.parse(serializeState(state)));
    expect(again?.profile.focus).toBeUndefined();

    state.profile.focus = {
      projectId: "missing",
      startedOn: "2099-01-01",
      endsOn: "2099-01-14",
    };
    const orphan = coerceLocalState(JSON.parse(serializeState(state)));
    expect(orphan?.profile.focus).toBeUndefined();
  });

  it("round-trips UI drafts and erase clears them", () => {
    withLocalStorage();
    saveUiDrafts({
      draftInput: "capture thoughts",
      adjustmentDraft: "move gym earlier",
    });
    expect(loadUiDrafts()).toEqual({
      draftInput: "capture thoughts",
      adjustmentDraft: "move gym earlier",
    });
    eraseUiDrafts();
    expect(loadUiDrafts()).toEqual({ draftInput: "", adjustmentDraft: "" });
  });
});
