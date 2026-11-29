import { describe, expect, it } from "vitest";
import { copyWeek, slotKey, weekName } from "./planner";

describe("weekName", () => {
  it("names the weeks around this one", () => {
    expect(weekName("2026-11-23", "2026-11-23")).toBe("Esta semana");
    expect(weekName("2026-11-30", "2026-11-23")).toBe("La semana que viene");
    expect(weekName("2026-11-16", "2026-11-23")).toBe("La semana pasada");
    expect(weekName("2026-12-07", "2026-11-23")).toBeNull();
  });
});

describe("copyWeek", () => {
  const source = [
    { date: "2026-11-16", slot: "BREAKFAST" as const, name: "Oats", ingredients: null },
    { date: "2026-11-16", slot: "LUNCH" as const, name: "Chicken", ingredients: null },
    { date: "2026-11-16", slot: "LUNCH" as const, name: "Rice", ingredients: null },
    { date: "2026-11-22", slot: "DINNER" as const, name: "Sushi", ingredients: null },
  ];

  it("moves meals to the same weekday of the target week", () => {
    const copies = copyWeek(source, "2026-11-16", "2026-11-30", new Set());
    expect(copies.map((c) => `${c.date} ${c.name}`)).toEqual(["2026-11-30 Oats", "2026-11-30 Chicken", "2026-11-30 Rice", "2026-12-06 Sushi"]);
  });

  it("never overwrites slots that are already planned", () => {
    const copies = copyWeek(source, "2026-11-16", "2026-11-23", new Set([slotKey("2026-11-23", "BREAKFAST")]));
    expect(copies.map((c) => c.name)).toEqual(["Chicken", "Rice", "Sushi"]);
  });
});
