import { describe, expect, it } from "vitest";
import { bestStreak, favouriteActivity, formatAmount, movedDays, todayHeadline } from "./stats";

describe("movedDays", () => {
  it("counts each day once, whatever was done", () => {
    const days = movedDays([
      { date: "2026-11-01", amount: 40, unit: "min" },
      { date: "2026-11-01", amount: 3, unit: "sets" },
      { date: "2026-11-02", amount: null, unit: null },
    ]);
    expect(days.size).toBe(2);
  });
});

describe("todayHeadline", () => {
  it("sums minutes when there are any", () => {
    expect(
      todayHeadline([
        { date: "d", amount: 30, unit: "min" },
        { date: "d", amount: 10, unit: "min" },
        { date: "d", amount: 3, unit: "sets" },
      ]),
    ).toEqual({ value: 40, label: "min moved today" });
  });

  it("falls back to counting entries", () => {
    expect(todayHeadline([{ date: "d", amount: null, unit: null }])).toEqual({ value: 1, label: "thing moved today" });
    expect(todayHeadline([])).toEqual({ value: 0, label: "things moved today" });
  });
});

describe("formatAmount", () => {
  it("formats numbers with units", () => {
    expect(formatAmount(8200, "steps")).toBe("8,200 steps");
    expect(formatAmount(40, "min")).toBe("40 min");
    expect(formatAmount(null, "min")).toBe("");
    expect(formatAmount(3, null)).toBe("3");
  });
});

describe("bestStreak", () => {
  it("finds the longest run of consecutive days", () => {
    expect(bestStreak(["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-05", "2026-11-06"])).toBe(3);
    expect(bestStreak([])).toBe(0);
  });
});

describe("favouriteActivity", () => {
  it("counts days, not entries", () => {
    expect(
      favouriteActivity([
        { date: "a", activity: "walk" },
        { date: "b", activity: "walk" },
        { date: "a", activity: "yoga" },
        { date: "a", activity: "yoga" },
      ]),
    ).toBe("walk");
    expect(favouriteActivity([])).toBeNull();
  });
});
