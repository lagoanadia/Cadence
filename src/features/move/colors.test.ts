import { describe, expect, it } from "vitest";
import { ACTIVITY_COLORS, activitiesByDay, colorFor, summarize } from "./colors";

describe("colorFor", () => {
  it("always gives the same activity the same color", () => {
    expect(colorFor("walk")).toBe(colorFor(" Walk "));
    expect(ACTIVITY_COLORS).toContain(colorFor("swim"));
  });
});

const entries = [
  { date: "2026-11-01", activity: "walk", amount: 30, unit: "min" },
  { date: "2026-11-01", activity: "walk", amount: 10, unit: "min" },
  { date: "2026-11-02", activity: "walk", amount: 20, unit: "min" },
  { date: "2026-11-02", activity: "dance", amount: null, unit: null },
];

describe("summarize", () => {
  it("counts days and totals per activity, most frequent first", () => {
    const [walk, dance] = summarize(entries);
    expect(walk).toMatchObject({ activity: "walk", days: 2, totals: [{ unit: "min", amount: 60 }] });
    expect(dance).toMatchObject({ activity: "dance", days: 1, totals: [] });
  });
});

describe("activitiesByDay", () => {
  it("lists each activity once per day", () => {
    const days = activitiesByDay(entries);
    expect(days.get("2026-11-01")).toEqual(["walk"]);
    expect(days.get("2026-11-02")).toEqual(["walk", "dance"]);
  });
});
