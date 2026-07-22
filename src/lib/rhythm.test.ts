import { describe, expect, it } from "vitest";
import {
  addNote,
  addRestAfterCurrent,
  beginRhythm,
  carryNote,
  completeNote,
  generationToDraft,
  removeNote,
  reorderNote,
  updateNote,
  viewAfterGeneratingFail,
} from "./rhythm";

const draft = generationToDraft(
  {
    title: "Test rhythm",
    summary: "A short sequence",
    assumptions: ["I’m assuming deep work comes first."],
    notes: [
      { id: "n1", type: "note", title: "Write" },
      { id: "n2", type: "note", title: "Message" },
      { id: "n3", type: "note", title: "Gym" },
    ],
  },
  "write, message, gym",
);

describe("rhythm transitions", () => {
  it("begins with the first note current", () => {
    const active = beginRhythm(draft);
    expect(active.status).toBe("active");
    expect(active.notes[0]?.status).toBe("current");
    expect(active.notes[1]?.status).toBe("upcoming");
  });

  it("completes a note and advances", () => {
    let active = beginRhythm(draft);
    active = completeNote(active);
    expect(active.notes[0]?.status).toBe("completed");
    expect(active.notes[1]?.status).toBe("current");
  });

  it("records durationMinutes from startedAt on complete and carry", () => {
    const start = new Date("2026-07-14T10:00:00");
    let active = beginRhythm(draft, start);
    expect(active.notes[0]?.startedAt).toBe(start.toISOString());

    active = completeNote(active, new Date("2026-07-14T10:45:00"));
    expect(active.notes[0]?.durationMinutes).toBe(45);
    expect(active.notes[0]?.completedAt).toBe(
      new Date("2026-07-14T10:45:00").toISOString(),
    );

    active = carryNote(active, new Date("2026-07-14T11:10:00"));
    expect(active.notes[1]?.durationMinutes).toBe(25);
  });

  it("carries a note forward", () => {
    let active = beginRhythm(draft);
    active = carryNote(active);
    expect(active.notes[0]?.status).toBe("carried");
    expect(active.notes[1]?.status).toBe("current");
  });

  it("adds a rest after the current note", () => {
    let active = beginRhythm(draft);
    active = addRestAfterCurrent(active);
    expect(active.notes[1]?.type).toBe("rest");
    expect(active.notes).toHaveLength(4);
  });

  it("edits, reorders, adds, and removes notes", () => {
    let rhythm = draft;
    rhythm = updateNote(rhythm, "n1", { title: "Shape interaction" });
    expect(rhythm.notes[0]?.title).toBe("Shape interaction");

    rhythm = reorderNote(rhythm, "n3", "up");
    expect(rhythm.notes[1]?.id).toBe("n3");

    rhythm = addNote(rhythm, "rest");
    expect(rhythm.notes.at(-1)?.type).toBe("rest");

    const before = rhythm.notes.length;
    rhythm = removeNote(rhythm, "n2");
    expect(rhythm.notes.length).toBe(before - 1);
  });

  it("preserves projectId on notes and strips it from rests", () => {
    const draft = generationToDraft(
      {
        title: "Threaded",
        summary: "Two projects",
        assumptions: [],
        notes: [
          {
            id: "n1",
            type: "note",
            title: "Ship score",
            projectId: "p-rhythm",
          },
          { id: "r1", type: "rest", title: "Rest", projectId: "p-rhythm" },
        ],
      },
      "context",
      undefined,
      [{ id: "p-rhythm", name: "RhythmOS" }],
    );
    expect(draft.notes[0]?.projectId).toBe("p-rhythm");
    expect(draft.notes[0]?.projectName).toBe("RhythmOS");
    expect(draft.notes[1]?.projectId).toBeUndefined();
    expect(draft.notes[1]?.projectName).toBeUndefined();
  });
});

describe("viewAfterGeneratingFail", () => {
  it("returns adjust when adjust fails with an active rhythm", () => {
    expect(viewAfterGeneratingFail("adjust", true)).toBe("adjust");
  });

  it("returns review when generate fails with an active rhythm", () => {
    expect(viewAfterGeneratingFail("generate", true)).toBe("review");
  });

  it("returns execute when recompose fails with an active rhythm", () => {
    expect(viewAfterGeneratingFail("recompose_remaining", true)).toBe(
      "execute",
    );
  });
});
