import { describe, expect, it } from "vitest";
import {
  SYSTEM_PROMPT,
  assumptionLooksSoft,
  buildUserPrompt,
} from "./prompts";

describe("buildUserPrompt", () => {
  it("includes projects and focus when provided", () => {
    const prompt = buildUserPrompt({
      mode: "generate",
      sourceInput: "Keep going.",
      recentReflections: [],
      corrections: [],
      projects: [{ id: "p1", name: "RhythmOS" }],
      focus: {
        projectId: "p1",
        name: "RhythmOS",
        endsOn: "2026-07-28",
      },
    });
    expect(prompt).toContain("p1: RhythmOS");
    expect(prompt).toContain("Active focus through 2026-07-28");
  });

  it("includes remaining-day clock guidance when local fields are set", () => {
    const prompt = buildUserPrompt({
      mode: "generate",
      sourceInput: "Keep going.",
      recentReflections: [],
      corrections: [],
      projects: [],
      localDateKey: "2026-07-21",
      localTime: "14:32",
      localWeekday: "Tue",
    });
    expect(prompt).toContain("User local time: Tue 2026-07-21 14:32");
    expect(prompt).toContain("skip dayparts that have already passed");
  });

  it("omits clock line when local fields are missing", () => {
    const prompt = buildUserPrompt({
      mode: "generate",
      sourceInput: "Keep going.",
      recentReflections: [],
      corrections: [],
      projects: [],
    });
    expect(prompt).not.toContain("User local time:");
  });
});

describe("assumption soft phrasing", () => {
  it("reinforces soft openings in the system prompt", () => {
    expect(SYSTEM_PROMPT).toContain("It looks like");
    expect(SYSTEM_PROMPT).toContain("correctable");
    expect(SYSTEM_PROMPT).toContain("explanations");
    expect(SYSTEM_PROMPT).toContain("anchor");
    expect(SYSTEM_PROMPT).toContain("remaining day");
  });

  it("detects soft vs firm assumption lines", () => {
    expect(assumptionLooksSoft("It sounds like deep work comes first.")).toBe(
      true,
    );
    expect(assumptionLooksSoft("I’m assuming the gym is optional.")).toBe(true);
    expect(assumptionLooksSoft("You must finish the deck today.")).toBe(false);
  });
});
