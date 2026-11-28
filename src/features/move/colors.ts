// Every activity gets its own color, always the same one ("walk" is always
// mint). The colors are all greens on purpose: the app's only color is green,
// so activities differ by shade, and the name is always shown next to the color.

export const ACTIVITY_COLORS = ["#5fbf4a", "#2f8f5b", "#9bd36a", "#1f6b3a", "#c2e59a", "#3fa58a", "#7aa83a"];

/** Same name → same color, without storing anything: a tiny hash of the name. */
export function colorFor(activity: string): string {
  let hash = 0;
  for (const char of activity.trim().toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return ACTIVITY_COLORS[hash % ACTIVITY_COLORS.length];
}

type Entry = { date: string; activity: string; amount: number | null; unit: string | null };

export type ActivitySummary = { activity: string; color: string; days: number; totals: { unit: string; amount: number }[] };

/** Monthly recap: per activity, on how many days and how much in total (per unit). Most frequent first. */
export function summarize(entries: Entry[]): ActivitySummary[] {
  const map = new Map<string, { days: Set<string>; totals: Map<string, number> }>();
  for (const entry of entries) {
    const item = map.get(entry.activity) ?? { days: new Set(), totals: new Map() };
    item.days.add(entry.date);
    if (entry.amount !== null && entry.unit) item.totals.set(entry.unit, (item.totals.get(entry.unit) ?? 0) + entry.amount);
    map.set(entry.activity, item);
  }
  return [...map.entries()]
    .map(([activity, item]) => ({
      activity,
      color: colorFor(activity),
      days: item.days.size,
      totals: [...item.totals.entries()].map(([unit, amount]) => ({ unit, amount })),
    }))
    .sort((a, b) => b.days - a.days || a.activity.localeCompare(b.activity));
}

/** The distinct activities of one day, in the order they were logged. */
export function activitiesByDay(entries: Entry[]): Map<string, string[]> {
  const days = new Map<string, string[]>();
  for (const entry of entries) {
    const list = days.get(entry.date) ?? [];
    if (!list.includes(entry.activity)) list.push(entry.activity);
    days.set(entry.date, list);
  }
  return days;
}
