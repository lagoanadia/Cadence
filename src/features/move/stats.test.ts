import { describe, expect, it } from "vitest";
import { formatAmount, movedDays, todayHeadline } from "./stats";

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
