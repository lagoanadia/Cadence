// Calorie maths for the food side. Pure functions: no DB, easy to test.

export const MEAL_SLOTS = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const;
export type MealSlotKey = (typeof MEAL_SLOTS)[number];

export const SLOT_LABELS: Record<MealSlotKey, string> = {
  BREAKFAST: "Desayuno",
  LUNCH: "Comida",
  DINNER: "Cena",
  SNACK: "Merienda",
};

/** kcal of a portion, from the food's kcal per 100 g. Rounded to a whole number. */
export function kcalForPortion(kcalPer100g: number, grams: number): number {
  if (!(kcalPer100g >= 0) || !(grams > 0)) return 0;
  return Math.round((kcalPer100g * grams) / 100);
}

type Entry = { kcal: number; eaten: boolean };

/** What the day looks like: eaten so far, planned but not eaten yet, and what's left. */
export function dayTotals(entries: Entry[], goal: number) {
  const eaten = entries.filter((e) => e.eaten).reduce((sum, e) => sum + e.kcal, 0);
  const planned = entries.filter((e) => !e.eaten).reduce((sum, e) => sum + e.kcal, 0);
  return { eaten, planned, left: goal - eaten };
}

/**
 * A sensible default slot for "now", so logging is one tap less.
 * Hours are the user's local hours (0-23).
 */
export function slotForHour(hour: number): MealSlotKey {
  if (hour < 11) return "BREAKFAST";
  if (hour < 16) return "LUNCH";
  if (hour >= 19) return "DINNER";
  return "SNACK";
}

/** "1,240" style thousands separator, written by hand so server and browser agree. */
export function formatKcal(value: number): string {
  const sign = value < 0 ? "−" : "";
  return sign + String(Math.abs(Math.round(value))).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
