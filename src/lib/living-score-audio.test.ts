import { describe, expect, it } from "vitest";
import {
  articulationFromBeats,
  compositionDurationSec,
} from "./living-score-audio";
import type { LivingScoreBar } from "./living-score";

describe("living-score-audio helpers", () => {
  it("computes a positive duration for bars with events", () => {
    const bar: LivingScoreBar = {
      id: "b1",
      rhythmId: "b1",
      rhythmIds: ["b1"],
      date: "2026-07-14",
      title: "Day",
      mappingVersion: 5,
      summary: "…",
      events: [
        {
          id: "e1",
          sourceType: "completed-note",
          order: 0,
          pitch: 261,
          duration: 1,
          isRest: false,
        },
        {
          id: "e2",
          sourceType: "rest",
          order: 1,
          duration: 1,
          isRest: true,
        },
      ],
    };
    expect(compositionDurationSec([bar])).toBeGreaterThan(1);
  });

  it("returns near-zero for empty compositions", () => {
    expect(compositionDurationSec([])).toBe(0);
  });

  it("articulates short notes as plucks and long as held", () => {
    const pluck = articulationFromBeats(0.5);
    const held = articulationFromBeats(2.5, true);
    expect(pluck.attack).toBeLessThan(held.attack);
    expect(held.release).toBeGreaterThan(pluck.release);
  });
});
