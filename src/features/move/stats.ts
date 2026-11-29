// Movement stats. Any entry counts: the point is that the day is marked as "moved".

type Entry = { date: string; amount: number | null; unit: string | null };

/** The set of days with at least one movement entry. */
export function movedDays(entries: Entry[]): Set<string> {
  return new Set(entries.map((entry) => entry.date));
}

/**
 * The headline for today: total minutes if any entry is in minutes,
 * otherwise how many things were done. Mixing units would be meaningless.
 */
export function todayHeadline(entries: Entry[]): { value: number; label: string } {
  const minutes = entries.filter((e) => e.unit === "min" && e.amount !== null).reduce((sum, e) => sum + (e.amount ?? 0), 0);
  if (minutes > 0) return { value: minutes, label: "min moved today" };
  return { value: entries.length, label: entries.length === 1 ? "thing moved today" : "things moved today" };
}

/** Units offered in the form. Free text is allowed too; these are just quick picks. */
export const MOVE_UNITS = ["min", "steps", "km", "sets", "reps"] as const;

/** "40 min", "8,200 steps", or just "" when there's no number. */
export function formatAmount(amount: number | null, unit: string | null): string {
  if (amount === null) return "";
  const number = String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return unit ? `${number} ${unit}` : number;
}

/** Longest run of consecutive days with movement. Days are DayKeys; order doesn't matter. */
export function bestStreak(days: Iterable<string>): number {
  const sorted = [...new Set(days)].sort();
  let best = 0;
  let run = 0;
  let previous: number | null = null;
  for (const day of sorted) {
    const time = Date.parse(`${day}T00:00:00Z`);
    run = previous !== null && time - previous === 86_400_000 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = time;
  }
  return best;
}

/** The activity done on the most days (ties: alphabetical), or null if none. */
export function favouriteActivity(entries: { date: string; activity: string }[]): string | null {
  const days = new Map<string, Set<string>>();
  for (const entry of entries) days.set(entry.activity, (days.get(entry.activity) ?? new Set()).add(entry.date));
  const ranked = [...days.entries()].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]));
  return ranked[0]?.[0] ?? null;
}
