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
