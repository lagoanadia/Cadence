import { addDays, type DayKey, diffInDays } from "@/lib/dates";
import type { MealSlotKey } from "./kcal";

/** The slots shown as columns in the week table. Snacks are logged but not planned. */
export const PLANNER_SLOTS = ["BREAKFAST", "LUNCH", "DINNER"] as const satisfies readonly MealSlotKey[];

/** "This week", "Next week", "Last week", or null for any other week. Both keys are Mondays. */
export function weekName(monday: DayKey, thisMonday: DayKey): string | null {
  const weeks = diffInDays(thisMonday, monday) / 7;
  if (weeks === 0) return "Esta semana";
  if (weeks === 1) return "La semana que viene";
  if (weeks === -1) return "La semana pasada";
  return null;
}

export type PlanSource = { date: DayKey; slot: MealSlotKey };

/**
 * Reuse a week: every meal from the source week moves to the same weekday of
 * the target week. Slots that already have something are left alone, so
 * copying never overwrites what you planned yourself. A slot can hold several foods
 * (chicken + rice for lunch): they all come along.
 */
export function copyWeek<T extends PlanSource>(source: T[], fromMonday: DayKey, toMonday: DayKey, taken: Set<string>): T[] {
  const shift = diffInDays(fromMonday, toMonday);
  const copies: T[] = [];
  for (const meal of source) {
    const date = addDays(meal.date, shift);
    if (taken.has(slotKey(date, meal.slot))) continue;
    copies.push({ ...meal, date });
  }
  return copies;
}

/** A string id for "this slot on this day", used to find what's already planned. */
export function slotKey(date: DayKey, slot: MealSlotKey): string {
  return `${date}|${slot}`;
}
