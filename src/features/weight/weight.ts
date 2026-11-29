// Weight helpers. Weight is stored as an integer number of tenths of a kilo
// (117.4 kg → 1174), so there are no floating point surprises.

/** Accepts "117.4", "117,4" (Spanish keyboards) or "117". Returns tenths, or null if invalid. */
export function parseKg(input: string): number | null {
  const normalized = input.trim().replace(",", ".");
  if (!/^\d{2,3}(\.\d)?$/.test(normalized)) return null;
  const tenths = Math.round(Number(normalized) * 10);
  return tenths >= 200 && tenths <= 4000 ? tenths : null;
}

/** 1174 → "117.4" */
export function formatKg(tenths: number): string {
  return (tenths / 10).toFixed(1);
}

type Entry = { date: string; kgTenths: number };

/** Change from the first entry to the latest, in tenths (negative = lost). Entries sorted by date. */
export function changeSinceStart(entries: Entry[]): number {
  if (entries.length < 2) return 0;
  return entries[entries.length - 1].kgTenths - entries[0].kgTenths;
}

/** "−2.6 kg" / "+0.4 kg" / "±0 kg" — the minus sign is a real one, for nice typography. */
export function formatChange(tenths: number): string {
  if (tenths === 0) return "±0 kg";
  return `${tenths < 0 ? "−" : "+"}${formatKg(Math.abs(tenths))} kg`;
}

/**
 * SVG path ("M x y L x y …") for a simple line chart in a width × height box.
 * Points are spread evenly; the y range has a little padding so the line never
 * touches the edges.
 */
export function chartPath(values: number[], width: number, height: number): string {
  if (values.length === 0) return "";
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pad = height * 0.1;
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  return values
    .map((value, i) => {
      const x = values.length > 1 ? i * step : width / 2;
      const y = pad + (1 - (value - min) / range) * (height - pad * 2);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

/** The [x, y] of each point in the chart, same scale as chartPath (for the little square markers). */
export function chartPoints(values: number[], width: number, height: number): [number, number][] {
  return chartPath(values, width, height)
    .split(/[ML]/)
    .filter(Boolean)
    .map((pair) => pair.trim().split(" ").map(Number) as [number, number]);
}

export const RANGES = ["1m", "3m", "all"] as const;
export type Range = (typeof RANGES)[number];

/** Entries inside the range, counting back from today (DayKeys compare as strings). */
export function inRange<T extends { date: string }>(entries: T[], range: Range, today: string): T[] {
  if (range === "all") return entries;
  const months = range === "1m" ? 1 : 3;
  const [y, m, d] = today.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1 - months, d)).toISOString().slice(0, 10);
  return entries.filter((entry) => entry.date >= start);
}

/** Newest first, each with the change from the weigh-in before it (null for the first ever). */
export function withDeltas(entries: Entry[]): (Entry & { delta: number | null })[] {
  return entries.map((entry, i) => ({ ...entry, delta: i === 0 ? null : entry.kgTenths - entries[i - 1].kgTenths })).reverse();
}
