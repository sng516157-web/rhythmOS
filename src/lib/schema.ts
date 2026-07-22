import { z } from "zod";
import { MAX_PROJECTS } from "./projects";

export const MAX_TEXT_CHARS = 4000;
export const MAX_TOTAL_CONTEXT_CHARS = 8000;

export const NoteRoleSchema = z.enum(["anchor", "deep", "admin", "optional"]);

export const RhythmNoteSchema = z.object({
  id: z.string().min(1).max(80),
  type: z.enum(["note", "rest"]),
  title: z.string().min(1).max(200),
  description: z.string().max(500).optional(),
  intention: z.string().max(300).optional(),
  role: NoteRoleSchema.optional(),
  projectId: z.string().min(1).max(80).optional(),
});

export const SequencingExplanationSchema = z.object({
  id: z.string().min(1).max(80),
  text: z.string().min(1).max(180),
  relatesToNoteIds: z.array(z.string().max(80)).max(6).optional(),
});

export const RhythmGenerationSchema = z.object({
  title: z.string().min(1).max(120),
  summary: z.string().min(1).max(500),
  assumptions: z.array(z.string().min(1).max(300)).max(8),
  explanations: z.array(SequencingExplanationSchema).max(3).optional(),
  notes: z.array(RhythmNoteSchema).min(1).max(12),
});

export const ReflectionContextSchema = z.object({
  createdAt: z.string().max(40),
  movedForward: z.string().max(MAX_TEXT_CHARS),
  feltWrong: z.string().max(MAX_TEXT_CHARS),
  remember: z.string().max(MAX_TEXT_CHARS),
});

export const ProjectContextSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(80),
});

export const FocusContextSchema = z.object({
  projectId: z.string().min(1).max(80),
  name: z.string().min(1).max(80),
  endsOn: z.string().min(1).max(40),
});

export const CurrentRhythmSchema = z.object({
  title: z.string().max(120),
  summary: z.string().max(500),
  assumptions: z.array(z.string().max(300)).max(8),
  notes: z
    .array(
      z.object({
        id: z.string().max(80),
        type: z.enum(["note", "rest"]),
        title: z.string().max(200),
        description: z.string().max(500).optional(),
        intention: z.string().max(300).optional(),
        role: NoteRoleSchema.optional(),
        projectId: z.string().max(80).optional(),
        status: z
          .enum(["upcoming", "current", "completed", "carried", "skipped"])
          .optional(),
      }),
    )
    .max(12),
});

export const GenerateRequestSchema = z
  .object({
    mode: z.enum(["generate", "adjust", "recompose_remaining"]),
    sourceInput: z.string().min(1).max(MAX_TEXT_CHARS),
    adjustmentRequest: z.string().max(MAX_TEXT_CHARS).optional(),
    currentRhythm: CurrentRhythmSchema.optional(),
    frozenNoteIds: z.array(z.string().max(80)).max(12).optional(),
    recentReflections: z.array(ReflectionContextSchema).max(5).default([]),
    corrections: z.array(z.string().max(300)).max(10).default([]),
    projects: z.array(ProjectContextSchema).max(MAX_PROJECTS).default([]),
    focus: FocusContextSchema.optional(),
    /** Device-local calendar day (YYYY-MM-DD). */
    localDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    /** Device-local 24h clock HH:mm. */
    localTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    /** Short weekday label from the device locale (e.g. Tue). */
    localWeekday: z.string().min(1).max(16).optional(),
  })
  .superRefine((val, ctx) => {
    if (
      (val.mode === "adjust" || val.mode === "recompose_remaining") &&
      !val.adjustmentRequest?.trim()
    ) {
      ctx.addIssue({
        code: "custom",
        message: "adjustmentRequest is required for adjust/recompose modes",
        path: ["adjustmentRequest"],
      });
    }
    if (
      (val.mode === "adjust" || val.mode === "recompose_remaining") &&
      !val.currentRhythm
    ) {
      ctx.addIssue({
        code: "custom",
        message: "currentRhythm is required for adjust/recompose modes",
        path: ["currentRhythm"],
      });
    }
    if (val.focus) {
      const known = new Set(val.projects.map((p) => p.id));
      if (!known.has(val.focus.projectId)) {
        ctx.addIssue({
          code: "custom",
          message: "focus.projectId must match a project in projects",
          path: ["focus", "projectId"],
        });
      }
    }

    const total =
      val.sourceInput.length +
      (val.adjustmentRequest?.length ?? 0) +
      (val.currentRhythm
        ? JSON.stringify(val.currentRhythm).length
        : 0) +
      JSON.stringify(val.recentReflections).length +
      JSON.stringify(val.corrections).length +
      JSON.stringify(val.projects).length +
      (val.focus ? JSON.stringify(val.focus).length : 0) +
      (val.localDateKey?.length ?? 0) +
      (val.localTime?.length ?? 0) +
      (val.localWeekday?.length ?? 0);

    if (total > MAX_TOTAL_CONTEXT_CHARS) {
      ctx.addIssue({
        code: "custom",
        message: "Request context exceeds size limit",
        path: ["sourceInput"],
      });
    }
  });

export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;

export const LookBackPeriodEntrySchema = z.object({
  rhythmTitle: z.string().max(120),
  createdAt: z.string().max(40),
  completedNotes: z.array(z.string().max(80)).max(20),
  carriedNotes: z.array(z.string().max(80)).max(20),
  reflection: z
    .object({
      movedForward: z.string().max(400),
      feltWrong: z.string().max(400),
      remember: z.string().max(400),
    })
    .optional(),
});

export const LookBackRequestSchema = z
  .object({
    entries: z.array(LookBackPeriodEntrySchema).min(1).max(8),
  })
  .superRefine((val, ctx) => {
    if (JSON.stringify(val.entries).length > MAX_TOTAL_CONTEXT_CHARS) {
      ctx.addIssue({
        code: "custom",
        message: "Request context exceeds size limit",
        path: ["entries"],
      });
    }
  });

export const LookBackSummariesSchema = z.object({
  summary: z.string().min(1).max(400),
});

export type LookBackRequest = z.infer<typeof LookBackRequestSchema>;
export type LookBackSummariesResponse = z.infer<typeof LookBackSummariesSchema>;

export function parseRhythmGeneration(data: unknown) {
  return RhythmGenerationSchema.safeParse(data);
}

export function parseGenerateRequest(data: unknown) {
  return GenerateRequestSchema.safeParse(data);
}

export function parseLookBackRequest(data: unknown) {
  return LookBackRequestSchema.safeParse(data);
}

export function parseLookBackSummaries(data: unknown) {
  return LookBackSummariesSchema.safeParse(data);
}

export const WaitlistSourceSchema = z.enum(["welcome", "settings", "manifesto"]);

export const WaitlistRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3)
    .max(254)
    .email()
    .transform((v) => v.toLowerCase()),
  source: WaitlistSourceSchema.default("welcome"),
});

export type WaitlistRequest = z.infer<typeof WaitlistRequestSchema>;

export function parseWaitlistRequest(data: unknown) {
  return WaitlistRequestSchema.safeParse(data);
}
