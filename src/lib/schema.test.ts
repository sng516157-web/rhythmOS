import { describe, expect, it } from "vitest";
import {
  MAX_TOTAL_CONTEXT_CHARS,
  parseGenerateRequest,
  parseLookBackRequest,
  parseLookBackSummaries,
  parseRhythmGeneration,
  parseWaitlistRequest,
} from "./schema";

const validGeneration = {
  title: "A steady day",
  summary: "Focus, a rest, then messages.",
  assumptions: ["It sounds like RhythmOS is the main focus."],
  notes: [
    { id: "n1", type: "note", title: "Shape the first interaction" },
    { id: "r1", type: "rest", title: "Rest and reset" },
    { id: "n2", type: "note", title: "Reply to messages" },
  ],
};

describe("parseRhythmGeneration", () => {
  it("accepts a valid rhythm payload", () => {
    const result = parseRhythmGeneration(validGeneration);
    expect(result.success).toBe(true);
  });

  it("rejects empty notes and unknown types", () => {
    expect(parseRhythmGeneration({ ...validGeneration, notes: [] }).success).toBe(
      false,
    );
    expect(
      parseRhythmGeneration({
        ...validGeneration,
        notes: [{ id: "x", type: "task", title: "Nope" }],
      }).success,
    ).toBe(false);
  });
  it("accepts optional projectId on notes", () => {
    const result = parseRhythmGeneration({
      ...validGeneration,
      notes: [
        {
          id: "n1",
          type: "note",
          title: "Ship",
          projectId: "p1",
        },
        { id: "r1", type: "rest", title: "Rest" },
      ],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.notes[0]?.projectId).toBe("p1");
    }
  });

  it("accepts role labels and explanations", () => {
    const result = parseRhythmGeneration({
      ...validGeneration,
      explanations: [
        {
          id: "e1",
          text: "I placed deep work first because mornings are clearer.",
        },
      ],
      notes: [
        { id: "n1", type: "note", title: "Prototype", role: "deep" },
        { id: "r1", type: "rest", title: "Rest" },
      ],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.notes[0]?.role).toBe("deep");
      expect(result.data.explanations?.[0]?.text).toContain("deep work");
    }
  });
});

describe("parseGenerateRequest", () => {
  it("accepts a generate request with defaults", () => {
    const result = parseGenerateRequest({
      mode: "generate",
      sourceInput: "Work on RhythmOS and go to the gym.",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.recentReflections).toEqual([]);
      expect(result.data.corrections).toEqual([]);
      expect(result.data.projects).toEqual([]);
    }
  });

  it("accepts projects and matching focus", () => {
    const result = parseGenerateRequest({
      mode: "generate",
      sourceInput: "Keep going on RhythmOS.",
      projects: [{ id: "p1", name: "RhythmOS" }],
      focus: {
        projectId: "p1",
        name: "RhythmOS",
        endsOn: "2026-07-28",
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects focus that is not in projects", () => {
    const result = parseGenerateRequest({
      mode: "generate",
      sourceInput: "Keep going.",
      projects: [{ id: "p1", name: "RhythmOS" }],
      focus: {
        projectId: "missing",
        name: "X",
        endsOn: "2026-07-28",
      },
    });
    expect(result.success).toBe(false);
  });

  it("requires adjustment fields for adjust mode", () => {
    const result = parseGenerateRequest({
      mode: "adjust",
      sourceInput: "Work on RhythmOS",
    });
    expect(result.success).toBe(false);
  });

  it("rejects oversized context", () => {
    const huge = "a".repeat(MAX_TOTAL_CONTEXT_CHARS);
    const result = parseGenerateRequest({
      mode: "generate",
      sourceInput: huge,
    });
    expect(result.success).toBe(false);
  });

  it("accepts local clock fields", () => {
    const result = parseGenerateRequest({
      mode: "generate",
      sourceInput: "Finish the deck.",
      localDateKey: "2026-07-21",
      localTime: "14:32",
      localWeekday: "Tue",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.localDateKey).toBe("2026-07-21");
      expect(result.data.localTime).toBe("14:32");
      expect(result.data.localWeekday).toBe("Tue");
    }
  });
});

describe("lookback schemas", () => {
  it("accepts yesterday entries and a summary", () => {
    const request = parseLookBackRequest({
      entries: [
        {
          rhythmTitle: "Steady morning",
          createdAt: new Date().toISOString(),
          completedNotes: ["Write"],
          carriedNotes: [],
        },
      ],
    });
    expect(request.success).toBe(true);

    const summaries = parseLookBackSummaries({
      summary: "It looks like writing moved forward yesterday.",
    });
    expect(summaries.success).toBe(true);
  });

  it("rejects empty entries and empty summaries", () => {
    expect(parseLookBackRequest({ entries: [] }).success).toBe(false);
    expect(parseLookBackSummaries({}).success).toBe(false);
  });
});

describe("parseWaitlistRequest", () => {
  it("lowercases email and defaults source", () => {
    const result = parseWaitlistRequest({ email: "You@Example.COM" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("you@example.com");
      expect(result.data.source).toBe("welcome");
    }
  });

  it("rejects invalid email", () => {
    expect(parseWaitlistRequest({ email: "nope" }).success).toBe(false);
  });
});
