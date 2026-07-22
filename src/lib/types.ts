export type NoteType = "note" | "rest";
export type NoteStatus = "upcoming" | "current" | "completed" | "carried" | "skipped";
export type RhythmStatus = "draft" | "active" | "completed" | "ended";
export type ThemeSetting = "light" | "dark" | "system";

export type AppView =
  | "welcome"
  | "score-demo"
  | "capture"
  | "generating"
  | "review"
  | "adjust"
  | "execute"
  | "reflect"
  | "history"
  | "projects"
  | "settings"
  | "living-score";

/** Light composition labels — rests omit role. */
export type NoteRole = "anchor" | "deep" | "admin" | "optional";

export type SequencingExplanation = {
  id: string;
  text: string;
  relatesToNoteIds?: string[];
};

export type Project = {
  id: string;
  name: string;
};

/** Optional sprint window: prefer this project until endsOn (local date key). */
export type FocusHorizon = {
  projectId: string;
  startedOn: string;
  endsOn: string;
};

export type RhythmNote = {
  id: string;
  type: NoteType;
  title: string;
  description?: string;
  intention?: string;
  role?: NoteRole;
  /** Soft thread label; rests never carry this. */
  projectId?: string;
  /** Frozen display name at compose time; survives rename/remove. */
  projectName?: string;
};

export type RhythmGeneration = {
  title: string;
  summary: string;
  assumptions: string[];
  explanations?: SequencingExplanation[];
  notes: RhythmNote[];
};

export type RhythmNoteState = {
  id: string;
  type: NoteType;
  title: string;
  description?: string;
  intention?: string;
  role?: NoteRole;
  projectId?: string;
  /** Frozen display name at compose time; survives rename/remove. */
  projectName?: string;
  status: NoteStatus;
  /** When this note became current (wall clock for duration). */
  startedAt?: string;
  completedAt?: string;
  /** Minutes spent on the note (from startedAt → complete/carry). */
  durationMinutes?: number;
};

export type DailyRhythm = {
  id: string;
  createdAt: string;
  sourceInput: string;
  title: string;
  summary: string;
  assumptions: string[];
  explanations?: SequencingExplanation[];
  notes: RhythmNoteState[];
  status: RhythmStatus;
};

export type Reflection = {
  id: string;
  createdAt: string;
  rhythmId: string;
  movedForward: string;
  feltWrong: string;
  remember: string;
};

export type AICorrection = {
  id: string;
  createdAt: string;
  text: string;
};

export type LookBackCache = {
  fingerprint: string;
  generatedAt: string;
  summary: string;
  forDate: string;
};

export type RhythmOSLocalState = {
  version: number;
  profile: {
    hasSeenWelcome: boolean;
    hasSeenFounderLetter: boolean;
    /** One-time Living Score intro; existing users coerce to true. */
    hasSeenScoreDemo: boolean;
    initialContext?: string;
    rememberedPreferences?: string[];
    projects: Project[];
    focus?: FocusHorizon;
    /** ISO time when this browser joined the soft waitlist (optional). */
    waitlistJoinedAt?: string;
  };
  activeRhythm?: DailyRhythm;
  rhythmHistory: DailyRhythm[];
  reflections: Reflection[];
  aiCorrections: AICorrection[];
  lookBack?: LookBackCache;
  settings: {
    motionEnabled: boolean;
    theme: ThemeSetting;
  };
};

export const STORAGE_VERSION = 4;
export const STORAGE_KEY = "rhythmos-state-v1";
