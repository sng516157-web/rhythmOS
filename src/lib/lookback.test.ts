import { describe, expect, it } from "vitest";
import {
  buildPreviousCompositionEntries,
  lookBackFingerprint,
  previousCompositionReminders,
  type LookBackEntry,
} from "./lookback";
import type { DailyRhythm, Reflection } from "./types";

function rhythm(
  partial: Pick<DailyRhythm, "id" | "createdAt" | "title"> & {
    notes?: DailyRhythm["notes"];
  },
): DailyRhythm {
  return {
    id: partial.id,
    createdAt: partial.createdAt,
    sourceInput: "context",
    title: partial.title,
    summary: "summary",
    assumptions: [],
    status: "completed",
    notes: partial.notes ?? [
      {
        id: "n1",
        type: "note",
        title: "Shape interaction",
        status: "completed",
      },
    ],
  };
}

describe("previous composition lookback", () => {
  it("returns empty when history is empty", () => {
    expect(buildPreviousCompositionEntries([], [])).toHaveLength(0);
  });

  it("picks the newest composition regardless of calendar day", () => {
    const now = new Date("2026-07-15T12:00:00");
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const older = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    const entries = buildPreviousCompositionEntries(
      [
        rhythm({
          id: "y",
          createdAt: yesterday.toISOString(),
          title: "Yesterday",
        }),
        rhythm({ id: "t", createdAt: now.toISOString(), title: "Today" }),
        rhythm({ id: "o", createdAt: older.toISOString(), title: "Older" }),
      ],
      [],
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]?.rhythmTitle).toBe("Today");
  });

  it("includes older compositions when they are the newest", () => {
    const older = new Date("2026-07-10T09:00:00");
    const entries = buildPreviousCompositionEntries(
      [rhythm({ id: "o", createdAt: older.toISOString(), title: "Older" })],
      [],
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]?.rhythmTitle).toBe("Older");
  });

  it("attaches reflections and changes the fingerprint", () => {
    const item = rhythm({
      id: "r3",
      createdAt: "2026-07-14T10:00:00.000Z",
      title: "With reflection",
    });
    const reflection: Reflection = {
      id: "rf1",
      createdAt: "2026-07-14T18:00:00.000Z",
      rhythmId: "r3",
      movedForward: "Prototype",
      feltWrong: "",
      remember: "Start lighter",
    };
    const without = buildPreviousCompositionEntries([item], []);
    const withReflection = buildPreviousCompositionEntries(
      [item],
      [reflection],
    );
    expect(withReflection[0]?.reflection?.movedForward).toBe("Prototype");
    expect(lookBackFingerprint(without)).not.toBe(
      lookBackFingerprint(withReflection),
    );
  });

  it("changes fingerprint when carried notes or remember text change", () => {
    const base: LookBackEntry = {
      rhythmTitle: "Day",
      createdAt: "2026-07-14T10:00:00.000Z",
      completedNotes: ["A"],
      carriedNotes: [],
    };
    const withCarry: LookBackEntry = {
      ...base,
      carriedNotes: ["B"],
    };
    const withRemember: LookBackEntry = {
      ...base,
      reflection: {
        movedForward: "",
        feltWrong: "",
        remember: "Protect mornings",
      },
    };
    expect(lookBackFingerprint([base])).not.toBe(
      lookBackFingerprint([withCarry]),
    );
    expect(lookBackFingerprint([base])).not.toBe(
      lookBackFingerprint([withRemember]),
    );
  });

  it("extracts reminder lines from the previous composition reflection", () => {
    const item = rhythm({
      id: "r1",
      createdAt: "2026-07-14T10:00:00.000Z",
      title: "Day",
    });
    expect(previousCompositionReminders([item], [])).toEqual([]);
    expect(
      previousCompositionReminders(
        [item],
        [
          {
            id: "rf1",
            createdAt: "2026-07-14T18:00:00.000Z",
            rhythmId: "r1",
            movedForward: "",
            feltWrong: "",
            remember: "Protect mornings\n- Start lighter",
          },
        ],
      ),
    ).toEqual(["Protect mornings", "Start lighter"]);
  });
});
