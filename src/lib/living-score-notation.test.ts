import { describe, expect, it } from "vitest";
import {
  beatsToNoteValue,
  keyForStaffLane,
  PROJECT_MOTIF_COLORS,
  projectMotifColor,
  vexDuration,
} from "./living-score-notation";

describe("living-score-notation", () => {
  it("maps beats onto standard note values", () => {
    expect(beatsToNoteValue(0.5)).toEqual({ base: "8", dots: 0 });
    expect(beatsToNoteValue(1)).toEqual({ base: "q", dots: 0 });
    expect(beatsToNoteValue(1.5)).toEqual({ base: "q", dots: 1 });
    expect(beatsToNoteValue(2)).toEqual({ base: "h", dots: 0 });
    expect(beatsToNoteValue(3)).toEqual({ base: "h", dots: 1 });
    expect(beatsToNoteValue(4)).toEqual({ base: "w", dots: 0 });
  });

  it("builds vex durations for notes and rests", () => {
    expect(vexDuration({ base: "q", dots: 0 }, false)).toBe("q");
    expect(vexDuration({ base: "h", dots: 0 }, true)).toBe("hr");
  });

  it("maps staff lanes onto treble keys", () => {
    expect(keyForStaffLane(0)).toBe("c/4");
    expect(keyForStaffLane(4)).toBe("c/5");
    expect(keyForStaffLane(99)).toBe("c/5");
  });

  it("maps project ids to a stable decorative color", () => {
    expect(projectMotifColor(undefined)).toBeUndefined();
    const a = projectMotifColor("p-rhythm");
    expect(a).toBe(projectMotifColor("p-rhythm"));
    expect(PROJECT_MOTIF_COLORS).toContain(a);
  });
});
