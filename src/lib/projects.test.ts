import { describe, expect, it } from "vitest";
import {
  activeFocus,
  addDaysDateKey,
  formatLocalClock,
  projectName,
  sanitizeNoteProjectId,
  todayDateKey,
} from "./projects";

describe("projects helpers", () => {
  it("expires focus past endsOn", () => {
    const projects = [{ id: "p1", name: "A" }];
    expect(
      activeFocus(
        { projectId: "p1", startedOn: "2026-01-01", endsOn: "2026-01-10" },
        projects,
        "2026-01-11",
      ),
    ).toBeUndefined();
    expect(
      activeFocus(
        { projectId: "p1", startedOn: "2026-01-01", endsOn: "2026-01-20" },
        projects,
        "2026-01-11",
      )?.projectId,
    ).toBe("p1");
  });

  it("adds days to a date key", () => {
    expect(addDaysDateKey("2026-07-14", 14)).toBe("2026-07-28");
  });

  it("sanitizes unknown and rest project ids", () => {
    const known = new Set(["p1"]);
    expect(sanitizeNoteProjectId("note", "p1", known)).toBe("p1");
    expect(sanitizeNoteProjectId("note", "x", known)).toBeUndefined();
    expect(sanitizeNoteProjectId("rest", "p1", known)).toBeUndefined();
  });

  it("todayDateKey is YYYY-MM-DD shaped", () => {
    expect(todayDateKey(new Date(2026, 6, 20))).toBe("2026-07-20");
  });

  it("formatLocalClock uses device-local date and HH:mm", () => {
    const clock = formatLocalClock(new Date(2026, 6, 21, 14, 32));
    expect(clock.localDateKey).toBe("2026-07-21");
    expect(clock.localTime).toBe("14:32");
    expect(clock.localWeekday).toBe("Tue");
  });

  it("prefers snapshot name over live lookup", () => {
    const projects = [{ id: "p1", name: "Renamed" }];
    expect(projectName(projects, "p1", "Original")).toBe("Original");
    expect(projectName(projects, "missing", "Frozen")).toBe("Frozen");
    expect(projectName(projects, "p1")).toBe("Renamed");
    expect(projectName(projects, "gone")).toBeUndefined();
  });
});
