import { describe, expect, it } from "vitest";
import {
  accessibleBarSummary,
  describeBar,
  durationFromGap,
  generateLivingScoreBar,
  LIVING_SCORE_MAPPING_VERSION,
  LIVING_SCORE_RULES,
  nearestHome,
  phraseArch,
  PENTATONIC_HZ,
  buildWeekSlots,
  targetLaneFromMetrics,
} from "./living-score";
import type { DailyRhythm, RhythmNoteState } from "./types";

function note(
  partial: Partial<RhythmNoteState> & Pick<RhythmNoteState, "id" | "status">,
): RhythmNoteState {
  return {
    type: "note",
    title: "Action",
    ...partial,
  };
}

function rhythm(notes: RhythmNoteState[], createdAt = "2026-07-14T07:30:00"): DailyRhythm {
  return {
    id: "rhythm-1",
    createdAt,
    sourceInput: "context",
    title: "Test day",
    summary: "summary",
    assumptions: [],
    status: "completed",
    notes,
  };
}

describe("generateLivingScoreBar", () => {
  it("is deterministic for the same rhythm", () => {
    const r = rhythm([
      note({
        id: "n1",
        status: "completed",
        title: "Write",
        completedAt: "2026-07-14T10:00:00",
      }),
      note({
        id: "r1",
        type: "rest",
        status: "completed",
        title: "Rest",
        completedAt: "2026-07-14T10:30:00",
      }),
      note({ id: "n2", status: "carried", title: "Carry" }),
      note({ id: "n3", status: "skipped", title: "Skip" }),
    ]);
    const a = generateLivingScoreBar(r);
    const b = generateLivingScoreBar(r);
    expect(a).toEqual(b);
    expect(a.mappingVersion).toBe(LIVING_SCORE_MAPPING_VERSION);
    expect(LIVING_SCORE_RULES.length).toBeGreaterThanOrEqual(5);
  });

  it("maps completed notes, rests, and carried notes; omits skipped", () => {
    const bar = generateLivingScoreBar(
      rhythm([
        note({
          id: "n1",
          status: "completed",
          completedAt: "2026-07-14T10:00:00",
        }),
        note({
          id: "rest1",
          type: "rest",
          status: "completed",
          completedAt: "2026-07-14T10:20:00",
        }),
        note({ id: "c1", status: "carried" }),
        note({ id: "s1", status: "skipped" }),
        note({ id: "u1", status: "upcoming" }),
      ]),
    );
    expect(bar.events).toHaveLength(3);
    expect(bar.events.map((e) => e.sourceType)).toEqual([
      "completed-note",
      "rest",
      "carried-note",
    ]);
    expect(bar.events[1]?.isRest).toBe(true);
    expect(bar.events[2]?.carriedIntoNextBar).toBe(true);
    expect(bar.events[0]?.pitch).toBe(PENTATONIC_HZ[bar.events[0]!.staffLane!]);
  });

  it("uses durationMinutes over completion-gap when present", () => {
    const shortTimed = generateLivingScoreBar(
      rhythm([
        note({
          id: "a",
          status: "completed",
          title: "Quick",
          completedAt: "2026-07-14T18:00:00",
          durationMinutes: 5,
        }),
      ]),
    );
    const longTimed = generateLivingScoreBar(
      rhythm([
        note({
          id: "a",
          status: "completed",
          title: "Quick",
          completedAt: "2026-07-14T18:00:00",
          durationMinutes: 120,
        }),
      ]),
    );
    expect(longTimed.events[0]!.duration).toBeGreaterThan(
      shortTimed.events[0]!.duration,
    );
  });

  it("uses longer gaps for longer beats and time-of-day for register", () => {
    const short = generateLivingScoreBar(
      rhythm([
        note({
          id: "a",
          status: "completed",
          title: "Hi",
          completedAt: "2026-07-14T09:15:00",
        }),
      ]),
    );
    const long = generateLivingScoreBar(
      rhythm([
        note({
          id: "a",
          status: "completed",
          title: "Deep multi-hour architecture redesign of the score mapper",
          completedAt: "2026-07-14T12:00:00",
        }),
      ]),
    );
    expect(long.events[0]!.duration).toBeGreaterThan(short.events[0]!.duration);

    const morning = generateLivingScoreBar(
      rhythm([
        note({
          id: "m",
          status: "completed",
          title: "Plan",
          completedAt: "2026-07-14T08:00:00",
        }),
      ]),
    );
    const evening = generateLivingScoreBar(
      rhythm([
        note({
          id: "e",
          status: "completed",
          title: "Plan",
          completedAt: "2026-07-14T20:00:00",
        }),
      ]),
    );
    expect(evening.events[0]!.staffLane!).toBeGreaterThan(
      morning.events[0]!.staffLane!,
    );
  });

  it("keeps consecutive pitches within a coherent step", () => {
    const bar = generateLivingScoreBar(
      rhythm([
        note({
          id: "a",
          status: "completed",
          title: "A",
          completedAt: "2026-07-14T08:00:00",
        }),
        note({
          id: "b",
          status: "completed",
          title: "Very long detailed architecture and product strategy note",
          completedAt: "2026-07-14T20:00:00",
        }),
      ]),
    );
    const a = bar.events[0]!.staffLane!;
    const b = bar.events[1]!.staffLane!;
    expect(Math.abs(b - a)).toBeLessThanOrEqual(2);
  });

  it("builds phrase arches and cadences toward home", () => {
    expect(phraseArch(1, 2)).toEqual([2]);
    expect(phraseArch(2, 3)[1]).toBe(nearestHome(3));

    const bar = generateLivingScoreBar(
      rhythm([
        note({
          id: "a",
          status: "completed",
          title: "Block one",
          completedAt: "2026-07-14T10:00:00",
          durationMinutes: 30,
        }),
        note({
          id: "b",
          status: "completed",
          title: "Block two",
          completedAt: "2026-07-14T10:40:00",
          durationMinutes: 30,
        }),
        note({
          id: "c",
          status: "completed",
          title: "Block three",
          completedAt: "2026-07-14T11:20:00",
          durationMinutes: 30,
        }),
        note({
          id: "d",
          status: "completed",
          title: "Block four",
          completedAt: "2026-07-14T12:00:00",
          durationMinutes: 30,
        }),
        note({
          id: "r",
          type: "rest",
          status: "completed",
          title: "Rest",
          completedAt: "2026-07-14T12:20:00",
          durationMinutes: 15,
        }),
        note({
          id: "e",
          status: "completed",
          title: "Evening",
          completedAt: "2026-07-14T19:00:00",
          durationMinutes: 25,
        }),
      ]),
    );

    const pitched = bar.events.filter((e) => !e.isRest);
    expect(pitched).toHaveLength(5);
    const phrase = pitched.slice(0, 4).map((e) => e.staffLane!);
    const mid = Math.max(phrase[1]!, phrase[2]!);
    const edge = Math.min(phrase[0]!, phrase[3]!);
    expect(mid).toBeGreaterThanOrEqual(edge);

    const last = pitched[pitched.length - 1]!.staffLane!;
    expect(Math.abs(last - nearestHome(last))).toBeLessThanOrEqual(1);
  });

  it("durationFromGap and targetLaneFromMetrics are stable buckets", () => {
    expect(durationFromGap(15, "note")).toBeLessThan(durationFromGap(120, "note"));
    expect(durationFromGap(60, "carried")).toBeGreaterThanOrEqual(2);
    expect(targetLaneFromMetrics(8, 0.3)).toBeLessThan(
      targetLaneFromMetrics(20, 0.3),
    );
  });

  it("handles an empty rhythm", () => {
    const bar = generateLivingScoreBar(rhythm([]));
    expect(bar.events).toEqual([]);
    expect(bar.summary).toContain("open bar");
  });

  it("describes sparse and rest-only bars without judgment", () => {
    expect(
      describeBar([
        {
          id: "e1",
          sourceType: "completed-note",
          order: 0,
          pitch: 261,
          duration: 1,
          isRest: false,
        },
      ]),
    ).toContain("one focused note");

    expect(
      describeBar([
        {
          id: "e2",
          sourceType: "rest",
          order: 0,
          duration: 1,
          isRest: true,
        },
      ]),
    ).toMatch(/quiet|recover|space/i);

    expect(
      accessibleBarSummary([
        {
          id: "e1",
          sourceType: "completed-note",
          order: 0,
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
      ]),
    ).toContain("completed note");
  });

  it("builds a week with empty slots for days without rhythms", () => {
    const slots = buildWeekSlots(
      [rhythm([note({ id: "n1", status: "completed" })], "2026-07-14T12:00:00")],
      new Date(2026, 6, 15), // Wed Jul 15 2026 local
    );
    expect(slots).toHaveLength(7);
    const withBar = slots.filter((s) => s.bar);
    expect(withBar.length).toBeGreaterThanOrEqual(1);
    expect(slots.some((s) => s.bar == null)).toBe(true);
  });

  it("merges same-day compositions into one bar with a phrase break", () => {
    const morning: DailyRhythm = {
      ...rhythm(
        [
          note({
            id: "m1",
            status: "completed",
            title: "Morning write",
            completedAt: "2026-07-14T09:00:00",
          }),
        ],
        "2026-07-14T08:00:00",
      ),
      id: "r-morning",
      title: "Morning",
    };
    const evening: DailyRhythm = {
      ...rhythm(
        [
          note({
            id: "e1",
            status: "completed",
            title: "Evening ship",
            completedAt: "2026-07-14T18:00:00",
          }),
        ],
        "2026-07-14T17:00:00",
      ),
      id: "r-evening",
      title: "Evening",
    };
    const otherDay: DailyRhythm = {
      ...rhythm(
        [note({ id: "o1", status: "completed", completedAt: "2026-07-15T10:00:00" })],
        "2026-07-15T09:00:00",
      ),
      id: "r-other",
      title: "Next day",
    };

    const slots = buildWeekSlots(
      [evening, morning, otherDay],
      new Date(2026, 6, 14),
    );
    const day14 = slots.find((s) => s.date === "2026-07-14");
    const day15 = slots.find((s) => s.date === "2026-07-15");
    expect(day14?.bar).toBeTruthy();
    expect(day15?.bar).toBeTruthy();
    expect(day14!.bar!.rhythmIds).toEqual(["r-morning", "r-evening"]);
    expect(day14!.bar!.title).toContain("Morning");
    expect(day14!.bar!.title).toContain("Evening");
    expect(day14!.bar!.summary).toMatch(/2 compositions/);
    expect(
      day14!.bar!.events.some((e) => e.id.startsWith("phrase-break-")),
    ).toBe(true);
    expect(day14!.bar!.events.some((e) => e.phraseIndex === 1)).toBe(true);
    expect(day15!.bar!.rhythmIds).toEqual(["r-other"]);
  });
});
