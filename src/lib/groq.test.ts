import { afterEach, describe, expect, it, vi } from "vitest";
import { generateLookBackWithGroq, generateRhythmWithGroq } from "./groq";

const validContent = JSON.stringify({
  title: "Focus then reset",
  summary: "Start with one clear note, then rest.",
  assumptions: ["It sounds like the prototype is central today."],
  notes: [
    { id: "n1", type: "note", title: "Shape the first interaction" },
    { id: "r1", type: "rest", title: "Rest and reset" },
  ],
});

describe("generateRhythmWithGroq", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("returns missing_key when DEEPSEEK_API_KEY is absent", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    const result = await generateRhythmWithGroq({
      mode: "generate",
      sourceInput: "Work on RhythmOS",
      recentReflections: [],
      corrections: [],
      projects: [],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("missing_key");
  });

  it("surfaces upstream 403 status for region/key blocks", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "sk-test");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        text: async () => JSON.stringify({ error: { message: "Forbidden" } }),
      }),
    );

    const result = await generateRhythmWithGroq({
      mode: "generate",
      sourceInput: "Work on RhythmOS",
      recentReflections: [],
      corrections: [],
      projects: [],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("upstream");
      expect(result.status).toBe(403);
    }
  });

  it("repairs once when the first response is invalid", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "test-key");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            choices: [{ message: { content: "{not-valid" } }],
          }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            choices: [{ message: { content: validContent } }],
          }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const result = await generateRhythmWithGroq({
      mode: "generate",
      sourceInput: "Work on RhythmOS and rest.",
      recentReflections: [],
      corrections: [],
      projects: [],
    });

    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    if (result.ok) expect(result.data.title).toBe("Focus then reset");
  });

  it("fails after a second invalid response", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "test-key");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          choices: [{ message: { content: '{"title":1}' } }],
        }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await generateRhythmWithGroq({
      mode: "generate",
      sourceInput: "Something simple",
      recentReflections: [],
      corrections: [],
      projects: [],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("invalid_output");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("generateLookBackWithGroq", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const lookBackRequest = {
    entries: [
      {
        rhythmTitle: "Steady morning",
        createdAt: new Date().toISOString(),
        completedNotes: ["Write"],
        carriedNotes: [],
      },
    ],
  };

  it("repairs invalid look-back JSON once", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "test-key");
    const validLookBack = JSON.stringify({
      summary: "It looks like writing moved forward.",
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            choices: [{ message: { content: "{nope" } }],
          }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            choices: [{ message: { content: validLookBack } }],
          }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const result = await generateLookBackWithGroq(lookBackRequest);
    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    if (result.ok) expect(result.data.summary).toContain("writing");
  });

  it("fails after a second invalid look-back response", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            choices: [{ message: { content: '{"summary":1}' } }],
          }),
      }),
    );

    const result = await generateLookBackWithGroq(lookBackRequest);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("invalid_output");
  });
});
