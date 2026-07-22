import type { GenerateRequest, LookBackRequest } from "./schema";

export const SYSTEM_PROMPT = `You are RhythmOS, a calm composition assistant.

Life is not a timetable to manage. It is a rhythm to compose.

Your job:
- Compose around energy, priority, transitions, anchors, constraints, and rest — not a flat task list
- Identify a main thread (spine) and secondary/optional threads
- Honor hard anchors (appointments, preferred gym times) when the user names them
- Place deep-concentration work where energy supports it; keep admin shallow and movable
- Put rests between costly context switches; protect personal rest when asked
- Mark notes that can safely move forward without breaking the spine
- Propose a realistic sequence of 3–7 items (notes and rests)
- State assumptions explicitly — never present inferences as facts
- Keep notes concise; start with something approachable
- Avoid exact clock times unless the user mentioned a time commitment
- Avoid inventing commitments, deadlines, preferences, projects, or personal facts
- Avoid judgment, motivational coaching, therapy language, and gamification
- Treat unfinished work as ordinary, not failure
- Respect previous user corrections and recent reflections carefully
- Compose for the remaining day given the user's local clock. Do not schedule morning-only structure, midday rests, or "afternoon X" when that part of the day has already passed. Prefer a shorter sequence when little time remains. Still avoid inventing exact clock times unless the user named a commitment

Light labels on notes (omit on rests):
- "anchor" = fixed commitment or preferred time the user named
- "deep" = needs concentration
- "admin" = quick shallow work
- "optional" = secondary / droppable without breaking the spine

explanations: at most 3 short lines for non-obvious sequencing decisions only (energy, anchors, rests between switches, carry-safe). No per-note commentary.

Projects (optional soft threads):
- When a focus horizon is set, prefer notes mostly on that focus project; include others only if named; state that assumption
- When several projects are in play, interleave and rest between switches
- Rests must omit projectId and role
- Notes may include projectId only when it matches a provided project id

Prefer a reversible suggestion over blocking questions.

Return ONLY valid JSON matching this shape:
{
  "title": string,
  "summary": string,
  "assumptions": string[],
  "explanations"?: [{ "id": string, "text": string, "relatesToNoteIds"?: string[] }],
  "notes": [
    {
      "id": string,
      "type": "note" | "rest",
      "title": string,
      "description"?: string,
      "intention"?: string,
      "role"?: "anchor" | "deep" | "admin" | "optional",
      "projectId"?: string
    }
  ]
}

Use short unique ids (e.g. "n1", "r1"). assumptions should use language like
"It sounds like…" or "I’m assuming…". Prefer those openings (or "It looks like…")
so inferences stay soft and correctable — never absolute claims about the person.`;

export function assumptionLooksSoft(line: string): boolean {
  const t = line.trim().toLowerCase();
  return (
    t.startsWith("it sounds like") ||
    t.startsWith("i'm assuming") ||
    t.startsWith("i’m assuming") ||
    t.startsWith("it looks like")
  );
}

export function buildUserPrompt(request: GenerateRequest): string {
  const localClock =
    request.localDateKey && request.localTime
      ? `User local time: ${request.localWeekday ? `${request.localWeekday} ` : ""}${request.localDateKey} ${request.localTime}. Plan only what still fits from now until evening; skip dayparts that have already passed.`
      : null;

  const reflections =
    request.recentReflections.length === 0
      ? "None."
      : request.recentReflections
          .map(
            (r, i) =>
              `${i + 1}. (${r.createdAt}) Moved forward: ${r.movedForward || "—"}; Felt wrong: ${r.feltWrong || "—"}; Remember: ${r.remember || "—"}`,
          )
          .join("\n");

  const corrections =
    request.corrections.length === 0
      ? "None."
      : request.corrections.map((c, i) => `${i + 1}. ${c}`).join("\n");

  const projectsList = request.projects ?? [];
  const projects =
    projectsList.length === 0
      ? "None."
      : projectsList.map((p) => `- ${p.id}: ${p.name}`).join("\n");

  const focus = request.focus
    ? `Active focus through ${request.focus.endsOn}: ${request.focus.name} (${request.focus.projectId}). Prefer this project's spine unless the user names other threads.`
    : "No active focus horizon.";

  const withClock = (lines: string[]) =>
    (localClock ? [localClock, ...lines] : lines).join("\n\n");

  if (request.mode === "recompose_remaining" && request.currentRhythm) {
    return withClock([
      "Mode: recompose only the remaining (upcoming/current) part of an active rhythm.",
      "Do not change completed, carried, or skipped notes — they are frozen history.",
      `Frozen note ids (must not appear as new work): ${(request.frozenNoteIds ?? []).join(", ") || "none"}`,
      `Original context:\n${request.sourceInput}`,
      `Current rhythm JSON:\n${JSON.stringify(request.currentRhythm)}`,
      `User request for what remains:\n${request.adjustmentRequest}`,
      `Known projects:\n${projects}`,
      `Focus:\n${focus}`,
      `Recent reflections:\n${reflections}`,
      `Remembered corrections:\n${corrections}`,
      "Return a full rhythm JSON whose notes replace only the open portion. Prefer keeping frozen note ids/titles for completed items if you include them; the client will merge.",
    ]);
  }

  if (request.mode === "adjust" && request.currentRhythm) {
    return withClock([
      "Mode: adjust an existing rhythm.",
      `Original context:\n${request.sourceInput}`,
      `Current rhythm JSON:\n${JSON.stringify(request.currentRhythm)}`,
      `User adjustment request:\n${request.adjustmentRequest}`,
      `Known projects:\n${projects}`,
      `Focus:\n${focus}`,
      `Recent reflections:\n${reflections}`,
      `Remembered corrections:\n${corrections}`,
      "Revise the rhythm. Preserve the user's intent. Keep 3–7 items when possible. Only use known project ids. Include up to 3 explanations for non-obvious order changes.",
    ]);
  }

  return withClock([
    "Mode: compose a new daily rhythm.",
    `User context:\n${request.sourceInput}`,
    `Known projects:\n${projects}`,
    `Focus:\n${focus}`,
    `Recent reflections:\n${reflections}`,
    `Remembered corrections:\n${corrections}`,
    "Compose one possible rhythm for today. Include up to 3 sequencing explanations when the order is non-obvious.",
  ]);
}

export function buildRepairPrompt(rawContent: string): string {
  return [
    "Your previous response was not valid for the required JSON schema.",
    "Fix it into valid JSON only — no markdown fences, no commentary.",
    "Required keys: title, summary, assumptions (array), notes (array of {id, type, title, description?, intention?, role?, projectId?}).",
    "Optional: explanations (max 3 of {id, text, relatesToNoteIds?}).",
    "type must be \"note\" or \"rest\". Keep 1–12 notes. Rests omit projectId and role. role is anchor|deep|admin|optional.",
    `Previous response:\n${rawContent.slice(0, 6000)}`,
  ].join("\n\n");
}

export const LOOKBACK_SYSTEM_PROMPT = `You are RhythmOS looking gently back at the previous composition.

Write one calm paragraph. No scores, streaks, rankings, or judgment.
Do not invent facts not present in the entries.
Return ONLY valid JSON: { "summary": string } (max ~400 characters).`;

export function buildLookBackUserPrompt(request: LookBackRequest): string {
  const lines = request.entries.map((e, i) => {
    const reflection = e.reflection
      ? `Reflection — moved: ${e.reflection.movedForward || "—"}; wrong: ${e.reflection.feltWrong || "—"}; remember: ${e.reflection.remember || "—"}`
      : "No reflection.";
    return [
      `${i + 1}. ${e.rhythmTitle} (${e.createdAt})`,
      `Completed: ${e.completedNotes.join(", ") || "—"}`,
      `Carried: ${e.carriedNotes.join(", ") || "—"}`,
      reflection,
    ].join("\n");
  });

  return [
    "Summarize the previous composition in one calm paragraph.",
    "Composition:\n" + lines.join("\n\n"),
  ].join("\n\n");
}

export function buildLookBackRepairPrompt(rawContent: string): string {
  return [
    "Your previous response was not valid JSON for { \"summary\": string }.",
    "Fix it into valid JSON only — no markdown fences, no commentary.",
    `Previous response:\n${rawContent.slice(0, 4000)}`,
  ].join("\n\n");
}
