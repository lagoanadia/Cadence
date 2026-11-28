import { describe, expect, it } from "vitest";
import { dayTotals, formatKcal, kcalForPortion, slotForHour } from "./kcal";

describe("kcalForPortion", () => {
  it("scales kcal per 100 g to the portion", () => {
    expect(kcalForPortion(165, 150)).toBe(248);
    expect(kcalForPortion(52, 100)).toBe(52);
  });

  it("returns 0 for empty or invalid portions", () => {
    expect(kcalForPortion(165, 0)).toBe(0);
    expect(kcalForPortion(Number.NaN, 100)).toBe(0);
  });
});

describe("dayTotals", () => {
  it("only counts eaten food against the goal", () => {
    const totals = dayTotals(
      [
        { kcal: 380, eaten: true },
        { kcal: 620, eaten: true },
        { kcal: 550, eaten: false },
      ],
      1800,
    );
    expect(totals).toEqual({ eaten: 1000, planned: 550, left: 800 });
  });

  it("can go below zero without breaking", () => {
    expect(dayTotals([{ kcal: 2000, eaten: true }], 1800).left).toBe(-200);
  });
});

describe("slotForHour", () => {
  it("picks the meal for the time of day", () => {
    expect(slotForHour(8)).toBe("BREAKFAST");
    expect(slotForHour(14)).toBe("LUNCH");
    expect(slotForHour(17)).toBe("SNACK");
    expect(slotForHour(21)).toBe("DINNER");
  });
});

describe("formatKcal", () => {
  it("adds thousands separators", () => {
    expect(formatKcal(1240)).toBe("1,240");
    expect(formatKcal(560)).toBe("560");
    expect(formatKcal(-200)).toBe("−200");
  });
});
