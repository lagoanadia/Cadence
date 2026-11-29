import { describe, expect, it } from "vitest";
import { changeSinceStart, chartPath, chartPoints, formatChange, formatKg, inRange, parseKg, withDeltas } from "./weight";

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

describe("chartPoints", () => {
  it("matches the path's points", () => {
    expect(chartPoints([1200, 1174], 300, 100)).toEqual([
      [0, 10],
      [300, 90],
    ]);
  });
});

describe("inRange", () => {
  const entries = [{ date: "2026-08-01" }, { date: "2026-10-15" }, { date: "2026-11-20" }];
  it("keeps the last month, three months, or everything", () => {
    expect(inRange(entries, "1m", "2026-11-29")).toHaveLength(1);
    expect(inRange(entries, "3m", "2026-11-29")).toHaveLength(2);
    expect(inRange(entries, "all", "2026-11-29")).toHaveLength(3);
  });
});

describe("withDeltas", () => {
  it("lists newest first with the change from the previous weigh-in", () => {
    const result = withDeltas([
      { date: "2026-11-01", kgTenths: 1200 },
      { date: "2026-11-08", kgTenths: 1195 },
      { date: "2026-11-15", kgTenths: 1197 },
    ]);
    expect(result.map((r) => r.delta)).toEqual([2, -5, null]);
  });
});
