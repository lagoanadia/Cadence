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
