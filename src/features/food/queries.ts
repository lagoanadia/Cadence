import "server-only";
import { db } from "@/lib/db";
import { type DayKey, dateToDayKey, dayKeyToDate } from "@/lib/dates";
import type { MealSlotKey } from "./kcal";

export type MealView = {
  id: string;
  slot: MealSlotKey;
  name: string;
  grams: number | null;
  kcal: number;
  eaten: boolean;
  /** Set when the partner wrote it ("Alex"), so the UI can say who planned it. */
  byPartner: string | null;
};

/** One person's meals for one day. Filtered by household AND user: both must match. */
export async function listMeals(householdId: string, userId: string, date: DayKey): Promise<MealView[]> {
  const [meals, members] = await Promise.all([
    db.mealEntry.findMany({
      where: { householdId, userId, date: dayKeyToDate(date) },
      orderBy: { createdAt: "asc" },
    }),
    listMembers(householdId),
  ]);
  const names = new Map(members.map((m) => [m.id, m.name]));
  return meals.map((meal) => ({
    id: meal.id,
    slot: meal.slot,
    name: meal.name,
    grams: meal.grams,
    kcal: meal.kcal,
    eaten: meal.eaten,
    byPartner: meal.createdById !== userId ? (names.get(meal.createdById) ?? "Partner") : null,
  }));
}

export async function listMembers(householdId: string) {
  const members = await db.user.findMany({
    where: { householdId },
    select: { id: true, name: true, email: true },
    orderBy: { createdAt: "asc" },
  });
  return members.map((m) => ({ id: m.id, name: m.name ?? m.email.split("@")[0] }));
}

/** The household's food list ("one version per food"), for search and quick picks. */
export async function listFoods(householdId: string) {
  return db.food.findMany({
    where: { householdId },
    select: { id: true, name: true, kcalPer100g: true },
    orderBy: { name: "asc" },
  });
}

export async function listShopping(householdId: string) {
  return db.shoppingItem.findMany({
    where: { householdId },
    select: { id: true, name: true, quantity: true, done: true },
    orderBy: [{ done: "asc" }, { createdAt: "asc" }],
  });
}

/** Days in a range that have any eaten food — used to mark the week strip. */
export async function loggedDays(householdId: string, userId: string, from: DayKey, to: DayKey): Promise<string[]> {
  const rows = await db.mealEntry.findMany({
    where: { householdId, userId, eaten: true, date: { gte: dayKeyToDate(from), lte: dayKeyToDate(to) } },
    select: { date: true },
    distinct: ["date"],
  });
  return rows.map((row) => dateToDayKey(row.date));
}
