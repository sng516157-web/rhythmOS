import type {
  AppView,
  DailyRhythm,
  RhythmGeneration,
  RhythmNoteState,
} from "./types";

export function newId(): string {
  return crypto.randomUUID();
}

/** Where to land after a generate/adjust API failure. */
export function viewAfterGeneratingFail(
  mode: "generate" | "adjust" | "recompose_remaining" | null | undefined,
  hasActiveRhythm: boolean,
): AppView {
  if (
    (mode === "adjust" || mode === "recompose_remaining") &&
    hasActiveRhythm
  ) {
    return mode === "recompose_remaining" ? "execute" : "adjust";
  }
  return hasActiveRhythm ? "review" : "capture";
}

export function generationToDraft(
  generation: RhythmGeneration,
  sourceInput: string,
  existingId?: string,
  projects: { id: string; name: string }[] = [],
): DailyRhythm {
  return {
    id: existingId ?? newId(),
    createdAt: new Date().toISOString(),
    sourceInput,
    title: generation.title,
    summary: generation.summary,
    assumptions: generation.assumptions,
    explanations: generation.explanations?.slice(0, 3),
    status: "draft",
    notes: generation.notes.map((note) => {
      const projectId = note.type === "rest" ? undefined : note.projectId;
      const projectName = projectId
        ? projects.find((p) => p.id === projectId)?.name
        : undefined;
      const role =
        note.type === "rest" || !note.role ? undefined : note.role;
      return {
        id: note.id || newId(),
        type: note.type,
        title: note.title,
        description: note.description,
        intention: note.intention,
        role,
        projectId,
        projectName,
        status: "upcoming" as const,
      };
    }),
  };
}

/** Keep frozen notes; replace open portion with new upcoming sequence. */
export function mergeRecomposeRemaining(
  current: DailyRhythm,
  generation: RhythmGeneration,
  projects: { id: string; name: string }[] = [],
): DailyRhythm {
  const frozen = current.notes.filter(
    (n) =>
      n.status === "completed" ||
      n.status === "carried" ||
      n.status === "skipped",
  );
  const draft = generationToDraft(
    generation,
    current.sourceInput,
    current.id,
    projects,
  );
  const open = draft.notes.map((n, i) =>
    i === 0 ? { ...n, status: "current" as const, startedAt: new Date().toISOString() } : n,
  );
  return {
    ...current,
    title: generation.title || current.title,
    summary: generation.summary || current.summary,
    assumptions: generation.assumptions.length
      ? generation.assumptions
      : current.assumptions,
    explanations: generation.explanations?.slice(0, 3) ?? current.explanations,
    status: "active",
    notes: [...frozen, ...open],
  };
}

function advanceCurrent(
  notes: RhythmNoteState[],
  nowIso = new Date().toISOString(),
): RhythmNoteState[] {
  const nextIndex = notes.findIndex(
    (n) => n.status === "upcoming" || n.status === "current",
  );
  return notes.map((note, i) => {
    if (note.status === "completed" || note.status === "carried" || note.status === "skipped") {
      return note;
    }
    if (i === nextIndex) {
      return {
        ...note,
        status: "current",
        startedAt: note.startedAt ?? nowIso,
      };
    }
    if (note.status === "current") {
      return { ...note, status: "upcoming", startedAt: undefined };
    }
    return note;
  });
}

/** Whole minutes on the note; at least 1 so instantaneous taps still register. */
export function elapsedMinutes(
  startedAt: string | undefined,
  nowIso: string,
): number {
  if (!startedAt) return 1;
  const ms = Date.parse(nowIso) - Date.parse(startedAt);
  if (!Number.isFinite(ms) || ms <= 0) return 1;
  return Math.max(1, Math.round(ms / 60_000));
}

function clearCurrent(notes: RhythmNoteState[]): RhythmNoteState[] {
  return notes.map((note) =>
    note.status === "current"
      ? { ...note, status: "upcoming", startedAt: undefined }
      : note,
  );
}

export function beginRhythm(
  rhythm: DailyRhythm,
  now = new Date(),
): DailyRhythm {
  const nowIso = now.toISOString();
  const cleared = clearCurrent(rhythm.notes);
  const started = advanceCurrent(cleared, nowIso);
  return { ...rhythm, status: "active", notes: started };
}

export function completeNote(
  rhythm: DailyRhythm,
  now = new Date(),
): DailyRhythm {
  const nowIso = now.toISOString();
  let notes = rhythm.notes.map((note) =>
    note.status === "current"
      ? {
          ...note,
          status: "completed" as const,
          completedAt: nowIso,
          durationMinutes: elapsedMinutes(note.startedAt, nowIso),
        }
      : note,
  );
  notes = advanceCurrent(notes, nowIso);
  const hasOpen = notes.some(
    (n) => n.status === "current" || n.status === "upcoming",
  );
  return {
    ...rhythm,
    notes,
    status: hasOpen ? "active" : "completed",
  };
}

export function carryNote(
  rhythm: DailyRhythm,
  now = new Date(),
): DailyRhythm {
  const nowIso = now.toISOString();
  let notes = rhythm.notes.map((note) =>
    note.status === "current"
      ? {
          ...note,
          status: "carried" as const,
          durationMinutes: elapsedMinutes(note.startedAt, nowIso),
        }
      : note,
  );
  notes = advanceCurrent(notes, nowIso);
  const hasOpen = notes.some(
    (n) => n.status === "current" || n.status === "upcoming",
  );
  return {
    ...rhythm,
    notes,
    status: hasOpen ? "active" : "ended",
  };
}

export function skipNote(
  rhythm: DailyRhythm,
  now = new Date(),
): DailyRhythm {
  const nowIso = now.toISOString();
  let notes = rhythm.notes.map((note) =>
    note.status === "current" ? { ...note, status: "skipped" as const } : note,
  );
  notes = advanceCurrent(notes, nowIso);
  const hasOpen = notes.some(
    (n) => n.status === "current" || n.status === "upcoming",
  );
  return {
    ...rhythm,
    notes,
    status: hasOpen ? "active" : "ended",
  };
}

export function addRestAfterCurrent(rhythm: DailyRhythm): DailyRhythm {
  const currentIndex = rhythm.notes.findIndex((n) => n.status === "current");
  const insertAt = currentIndex >= 0 ? currentIndex + 1 : rhythm.notes.length;
  const rest: RhythmNoteState = {
    id: newId(),
    type: "rest",
    title: "Rest and reset",
    description: "A short pause to recover before the next note.",
    status: "upcoming",
  };
  const notes = [...rhythm.notes];
  notes.splice(insertAt, 0, rest);
  return { ...rhythm, notes };
}

export function endRhythm(rhythm: DailyRhythm): DailyRhythm {
  return { ...rhythm, status: "ended" };
}

export function reorderNote(
  rhythm: DailyRhythm,
  noteId: string,
  direction: "up" | "down",
): DailyRhythm {
  const index = rhythm.notes.findIndex((n) => n.id === noteId);
  if (index < 0) return rhythm;
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (swapWith < 0 || swapWith >= rhythm.notes.length) return rhythm;
  const notes = [...rhythm.notes];
  [notes[index], notes[swapWith]] = [notes[swapWith], notes[index]];
  return { ...rhythm, notes };
}

export function updateNote(
  rhythm: DailyRhythm,
  noteId: string,
  patch: Partial<
    Pick<
      RhythmNoteState,
      "title" | "description" | "type" | "intention" | "role"
    >
  >,
): DailyRhythm {
  return {
    ...rhythm,
    notes: rhythm.notes.map((note) => {
      if (note.id !== noteId) return note;
      const next: RhythmNoteState = { ...note, ...patch };
      if ("role" in patch && (patch.role === undefined || patch.role === null)) {
        delete next.role;
      }
      if (next.type === "rest") {
        delete next.role;
        delete next.projectId;
        delete next.projectName;
      }
      return next;
    }),
  };
}

export function addNote(
  rhythm: DailyRhythm,
  type: "note" | "rest" = "note",
): DailyRhythm {
  const note: RhythmNoteState = {
    id: newId(),
    type,
    title: type === "rest" ? "Rest and reset" : "New note",
    description: "",
    status: "upcoming",
  };
  return { ...rhythm, notes: [...rhythm.notes, note] };
}

export function removeNote(rhythm: DailyRhythm, noteId: string): DailyRhythm {
  if (rhythm.notes.length <= 1) return rhythm;
  return {
    ...rhythm,
    notes: rhythm.notes.filter((n) => n.id !== noteId),
  };
}

export function currentNoteIndex(rhythm: DailyRhythm): number {
  return rhythm.notes.findIndex((n) => n.status === "current");
}

export function progressCounts(rhythm: DailyRhythm): {
  done: number;
  total: number;
} {
  const done = rhythm.notes.filter(
    (n) =>
      n.status === "completed" ||
      n.status === "carried" ||
      n.status === "skipped",
  ).length;
  return { done, total: rhythm.notes.length };
}
