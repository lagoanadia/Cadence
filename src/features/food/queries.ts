import "server-only";
import { db } from "@/lib/db";
import { type DayKey, dateToDayKey, dayKeyToDate } from "@/lib/dates";
import { type Ingredient, readIngredients } from "@/features/shopping/category";
import type { MealSlotKey } from "./kcal";

export type MealView = {
  id: string;
  date: DayKey;
  slot: MealSlotKey;
  name: string;
  grams: number | null;
  kcal: number;
  eaten: boolean;
  time: string | null;
  ingredients: Ingredient[];
  /** Set when the partner wrote it ("Alex"), so the UI can say who planned it. */
  byPartner: string | null;
  /** False when a partner planned it and keeps its kcal private (their "Partner sees" setting). */
  kcalShared: boolean;
};

/** One person's meals for one day. Filtered by household AND user: both must match. */
export async function listMeals(householdId: string, userId: string, date: DayKey): Promise<MealView[]> {
  return listMealsBetween(householdId, userId, date, date);
}

/** The meal planner: meals not eaten yet, from `from` to `to`, in date order. */
export async function listPlanned(householdId: string, userId: string, from: DayKey, to: DayKey): Promise<MealView[]> {
  return listMealsBetween(householdId, userId, from, to, false);
}

export async function listMealsBetween(householdId: string, userId: string, from: DayKey, to: DayKey, eaten?: boolean): Promise<MealView[]> {
  const [meals, members, sharers] = await Promise.all([
    db.mealEntry.findMany({
      where: { householdId, userId, date: { gte: dayKeyToDate(from), lte: dayKeyToDate(to) }, ...(eaten === undefined ? {} : { eaten }) },
      orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    }),
    listMembers(householdId),
    // Members who let their partner see kcal on the meals they plan
    db.userSettings.findMany({ where: { user: { householdId }, partnerKcal: true }, select: { userId: true } }),
  ]);
  const names = new Map(members.map((m) => [m.id, m.name]));
  const sharesKcal = new Set(sharers.map((s) => s.userId));
  return meals.map((meal) => ({
    id: meal.id,
    date: dateToDayKey(meal.date),
    slot: meal.slot,
    name: meal.name,
    grams: meal.grams,
    kcal: meal.kcal,
    eaten: meal.eaten,
    time: meal.time,
    ingredients: readIngredients(meal.ingredients),
    byPartner: meal.createdById !== userId ? (names.get(meal.createdById) ?? "Partner") : null,
    // Your own meals always show kcal (in kcal mode); a partner's only if they chose to share them
    kcalShared: meal.createdById === userId || sharesKcal.has(meal.createdById),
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
    select: { id: true, name: true, quantity: true, category: true, done: true },
    orderBy: [{ done: "asc" }, { createdAt: "asc" }],
  });
}

/** One meal by id, only if it belongs to this household AND this person (eater or planner). */
export async function getMeal(householdId: string, userId: string, mealId: string): Promise<MealView | null> {
  const meal = await db.mealEntry.findFirst({
    where: { id: mealId, householdId, OR: [{ userId }, { createdById: userId }] },
  });
  if (!meal) return null;
  const [members, creator] = await Promise.all([
    listMembers(householdId),
    meal.createdById === userId ? { partnerKcal: true } : db.userSettings.findUnique({ where: { userId: meal.createdById }, select: { partnerKcal: true } }),
  ]);
  return {
    id: meal.id,
    date: dateToDayKey(meal.date),
    slot: meal.slot,
    name: meal.name,
    grams: meal.grams,
    kcal: meal.kcal,
    eaten: meal.eaten,
    time: meal.time,
    ingredients: readIngredients(meal.ingredients),
    byPartner: meal.createdById !== userId ? (members.find((m) => m.id === meal.createdById)?.name ?? "Partner") : null,
    kcalShared: creator?.partnerKcal ?? false,
  };
}

/** For the week strip: which meal slots each day has, and whether they were eaten. */
export async function weekSlots(householdId: string, userId: string, from: DayKey, to: DayKey) {
  const rows = await db.mealEntry.findMany({
    where: { householdId, userId, date: { gte: dayKeyToDate(from), lte: dayKeyToDate(to) } },
    select: { date: true, slot: true, eaten: true },
  });
  const days = new Map<string, Map<MealSlotKey, boolean>>();
  for (const row of rows) {
    const key = dateToDayKey(row.date);
    const slots = days.get(key) ?? new Map<MealSlotKey, boolean>();
    slots.set(row.slot, (slots.get(row.slot) ?? false) || row.eaten);
    days.set(key, slots);
  }
  return days;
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
