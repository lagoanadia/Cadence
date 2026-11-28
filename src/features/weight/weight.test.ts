import { describe, expect, it } from "vitest";
import { changeSinceStart, chartPath, formatChange, formatKg, parseKg } from "./weight";

describe("parseKg", () => {
  it("accepts dots and commas", () => {
    expect(parseKg("117.4")).toBe(1174);
    expect(parseKg("117,4")).toBe(1174);
    expect(parseKg(" 98 ")).toBe(980);
  });

  it("rejects nonsense", () => {
    expect(parseKg("")).toBeNull();
    expect(parseKg("abc")).toBeNull();
    expect(parseKg("117.45")).toBeNull();
    expect(parseKg("5")).toBeNull();
  });
});

describe("formatting", () => {
  it("formats kilos and changes", () => {
    expect(formatKg(1174)).toBe("117.4");
    expect(formatChange(-26)).toBe("−2.6 kg");
    expect(formatChange(4)).toBe("+0.4 kg");
    expect(formatChange(0)).toBe("±0 kg");
  });
});

describe("changeSinceStart", () => {
  it("compares the latest entry with the first one", () => {
    const entries = [
      { date: "2026-11-01", kgTenths: 1200 },
      { date: "2026-11-10", kgTenths: 1190 },
      { date: "2026-11-28", kgTenths: 1174 },
    ];
    expect(changeSinceStart(entries)).toBe(-26);
    expect(changeSinceStart(entries.slice(0, 1))).toBe(0);
  });
});

describe("chartPath", () => {
  it("draws one point per value, highest value at the top", () => {
    const path = chartPath([1200, 1174], 300, 100);
    expect(path).toBe("M0.0 10.0 L300.0 90.0");
  });

  it("handles a single value and no values", () => {
    expect(chartPath([1174], 300, 100)).toBe("M150.0 90.0");
    expect(chartPath([], 300, 100)).toBe("");
  });
});
