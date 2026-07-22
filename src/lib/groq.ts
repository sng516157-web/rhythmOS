import {
  parseLookBackSummaries,
  parseRhythmGeneration,
  type GenerateRequest,
  type LookBackRequest,
  type LookBackSummariesResponse,
} from "./schema";
import type { RhythmGeneration } from "./types";
import { sanitizeNoteProjectId } from "./projects";
import {
  LOOKBACK_SYSTEM_PROMPT,
  SYSTEM_PROMPT,
  buildLookBackRepairPrompt,
  buildLookBackUserPrompt,
  buildRepairPrompt,
  buildUserPrompt,
} from "./prompts";

const DEEPSEEK_URL =
  process.env.DEEPSEEK_BASE_URL?.replace(/\/$/, "") ||
  "https://api.deepseek.com/chat/completions";

const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL || "deepseek-v4-flash";

export type GroqResult =
  | { ok: true; data: RhythmGeneration }
  | {
      ok: false;
      error: "missing_key" | "upstream" | "invalid_output";
      detail?: string;
      status?: number;
      message?: string;
    };

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

function readApiKey(): string | undefined {
  const key = process.env.DEEPSEEK_API_KEY?.trim();
  return key || undefined;
}

async function callDeepSeek(
  apiKey: string,
  messages: ChatMessage[],
): Promise<
  | { ok: true; content: string }
  | { ok: false; detail: string; status: number; message: string }
> {
  const res = await fetch(DEEPSEEK_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: DEEPSEEK_MODEL,
      temperature: 0.4,
      max_tokens: 2048,
      response_format: { type: "json_object" },
      messages,
    }),
  });

  const raw = await res.text();
  if (!res.ok) {
    let providerMessage = raw.slice(0, 200);
    try {
      const parsed = JSON.parse(raw) as { error?: { message?: string } };
      if (parsed.error?.message) providerMessage = parsed.error.message;
    } catch {
      // keep sliced text
    }
    return {
      ok: false,
      detail: `upstream_${res.status}`,
      status: res.status,
      message: providerMessage,
    };
  }

  let json: { choices?: { message?: { content?: string } }[] };
  try {
    json = JSON.parse(raw) as typeof json;
  } catch {
    return {
      ok: false,
      detail: "invalid_json_body",
      status: res.status,
      message: "Provider returned a non-JSON body.",
    };
  }

  const content = json.choices?.[0]?.message?.content;
  if (!content) {
    return {
      ok: false,
      detail: "empty_content",
      status: res.status,
      message: "Provider returned an empty completion.",
    };
  }
  return { ok: true, content };
}

function tryParseGeneration(content: string) {
  try {
    return parseRhythmGeneration(JSON.parse(content));
  } catch {
    return parseRhythmGeneration(null);
  }
}

function sanitizeGeneration(
  data: RhythmGeneration,
  request: GenerateRequest,
): RhythmGeneration {
  const known = new Set((request.projects ?? []).map((p) => p.id));
  return {
    ...data,
    notes: data.notes.map((note) => {
      const projectId = sanitizeNoteProjectId(note.type, note.projectId, known);
      if (projectId === note.projectId) return note;
      const next = { ...note };
      if (projectId) next.projectId = projectId;
      else delete next.projectId;
      return next;
    }),
  };
}

export function upstreamUserMessage(status?: number): string {
  if (status === 401) {
    return "DeepSeek rejected the API key. Check DEEPSEEK_API_KEY in .env.local, then restart the dev server.";
  }
  if (status === 403) {
    return "DeepSeek blocked this request (403). Check your account access or try again later.";
  }
  if (status === 429) {
    return "DeepSeek rate-limited the request. Wait a moment and try again.";
  }
  if (status === 400) {
    return "DeepSeek rejected the model or request parameters. Try again, or set DEEPSEEK_MODEL to a current model id (e.g. deepseek-v4-flash).";
  }
  return "The AI provider could not complete the request. Try again.";
}

export async function generateRhythmWithGroq(
  request: GenerateRequest,
): Promise<GroqResult> {
  const apiKey = readApiKey();
  if (!apiKey) {
    return { ok: false, error: "missing_key" };
  }

  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: buildUserPrompt(request) },
  ];

  const first = await callDeepSeek(apiKey, messages);
  if (!first.ok) {
    return {
      ok: false,
      error: "upstream",
      detail: first.detail,
      status: first.status,
      message: first.message,
    };
  }

  const parsed = tryParseGeneration(first.content);
  if (parsed.success) {
    return { ok: true, data: sanitizeGeneration(parsed.data, request) };
  }

  const repair = await callDeepSeek(apiKey, [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: buildRepairPrompt(first.content) },
  ]);

  if (!repair.ok) {
    return {
      ok: false,
      error: "invalid_output",
      detail: "repair_upstream",
      status: repair.status,
      message: repair.message,
    };
  }

  const repaired = tryParseGeneration(repair.content);
  if (repaired.success) {
    return { ok: true, data: sanitizeGeneration(repaired.data, request) };
  }

  return { ok: false, error: "invalid_output" };
}

export type LookBackGroqResult =
  | { ok: true; data: LookBackSummariesResponse }
  | {
      ok: false;
      error: "missing_key" | "upstream" | "invalid_output";
      detail?: string;
      status?: number;
      message?: string;
    };

function tryParseLookBack(content: string) {
  try {
    return parseLookBackSummaries(JSON.parse(content));
  } catch {
    return parseLookBackSummaries(null);
  }
}

export async function generateLookBackWithGroq(
  request: LookBackRequest,
): Promise<LookBackGroqResult> {
  const apiKey = readApiKey();
  if (!apiKey) {
    return { ok: false, error: "missing_key" };
  }

  const messages: ChatMessage[] = [
    { role: "system", content: LOOKBACK_SYSTEM_PROMPT },
    { role: "user", content: buildLookBackUserPrompt(request) },
  ];

  const first = await callDeepSeek(apiKey, messages);
  if (!first.ok) {
    return {
      ok: false,
      error: "upstream",
      detail: first.detail,
      status: first.status,
      message: first.message,
    };
  }

  const parsed = tryParseLookBack(first.content);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }

  const repair = await callDeepSeek(apiKey, [
    { role: "system", content: LOOKBACK_SYSTEM_PROMPT },
    { role: "user", content: buildLookBackRepairPrompt(first.content) },
  ]);

  if (!repair.ok) {
    return {
      ok: false,
      error: "invalid_output",
      detail: "repair_upstream",
      status: repair.status,
      message: repair.message,
    };
  }

  const repaired = tryParseLookBack(repair.content);
  if (repaired.success) {
    return { ok: true, data: repaired.data };
  }

  return { ok: false, error: "invalid_output" };
}
