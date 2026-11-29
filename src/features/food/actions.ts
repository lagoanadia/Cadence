"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { addDays, dateToDayKey, dayKeyToDate, isDayKey } from "@/lib/dates";
import { errorState, type FormState, formValue, successState, validationError } from "@/lib/form";
import { requireHouseholdId } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";
import { guessCategory, parseIngredients, readIngredients } from "@/features/shopping/category";
import { kcalForPortion, MEAL_SLOTS } from "./kcal";
import { copyWeek, PLANNER_SLOTS, slotKey } from "./planner";

const mealSchema = z
  .object({
    name: z.string().min(1, "What did you eat?").max(80),
    slot: z.enum(MEAL_SLOTS),
    date: z.string().refine(isDayKey, "Invalid date"),
    grams: z.coerce.number().int().min(1).max(5000).optional(),
    // Either kcal per 100 g (with grams) or a total kcal estimate
    kcalPer100g: z.coerce.number().int().min(0).max(900).optional(),
    kcal: z.coerce.number().int().min(0).max(5000).optional(),
    eaten: z.enum(["true", "false"]).transform((v) => v === "true"),
    forUserId: z.string().optional(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM").optional(),
    ingredients: z.string().max(2000).optional(),
  })
  .refine((m) => m.kcal !== undefined || (m.kcalPer100g !== undefined && m.grams !== undefined), {
    message: "Add the kcal, or kcal per 100 g and the grams",
    path: ["kcal"],
  });

/**
 * Saves a meal. If kcal per 100 g are given, the food is saved (or updated) in
 * the household's list, so next time it's one tap: one version per food.
 */
export async function logMealAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  const parsed = mealSchema.safeParse({
    name: formValue(formData, "name"),
    slot: formValue(formData, "slot"),
    date: formValue(formData, "date"),
    grams: formValue(formData, "grams"),
    kcalPer100g: formValue(formData, "kcalPer100g"),
    kcal: formValue(formData, "kcal"),
    eaten: formValue(formData, "eaten") ?? "true",
    forUserId: formValue(formData, "forUserId"),
    time: formValue(formData, "time"),
    ingredients: formValue(formData, "ingredients"),
  });
  if (!parsed.success) return validationError(parsed.error);
  const meal = parsed.data;

  // Planning for the partner is allowed, but only for someone in YOUR household
  let eaterId = userId;
  if (meal.forUserId && meal.forUserId !== userId) {
    const member = await db.user.findFirst({ where: { id: meal.forUserId, householdId }, select: { id: true } });
    if (!member) return errorState("That person isn't in your household.");
    eaterId = member.id;
  }

  const name = meal.name.trim();
  let foodId: string | null = null;
  let kcal = meal.kcal ?? 0;
  if (meal.kcalPer100g !== undefined) {
    const food = await db.food.upsert({
      where: { householdId_name: { householdId, name } },
      create: { householdId, name, kcalPer100g: meal.kcalPer100g },
      update: { kcalPer100g: meal.kcalPer100g },
    });
    foodId = food.id;
    if (meal.grams !== undefined) kcal = kcalForPortion(meal.kcalPer100g, meal.grams);
  }

  await db.mealEntry.create({
    data: {
      householdId,
      userId: eaterId,
      createdById: userId,
      date: dayKeyToDate(meal.date),
      slot: meal.slot,
      foodId,
      name,
      grams: meal.grams ?? null,
      kcal,
      eaten: meal.eaten,
      time: meal.time ?? null,
      ingredients: meal.ingredients ? parseIngredients(meal.ingredients) : undefined,
    },
  });
  revalidatePath("/", "layout");
  return successState(meal.eaten ? "Logged" : "Planned");
}

/** Planned → eaten (or back). Only the person who eats it, inside the household. */
export async function toggleEatenAction(mealId: string, eaten: boolean): Promise<void> {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  await db.mealEntry.updateMany({ where: { id: mealId, householdId, userId }, data: { eaten } });
  revalidatePath("/", "layout");
}

export async function deleteMealAction(mealId: string): Promise<void> {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  // Either the eater or the person who planned it can remove it
  await db.mealEntry.deleteMany({
    where: { id: mealId, householdId, OR: [{ userId }, { createdById: userId }] },
  });
  revalidatePath("/", "layout");
}

// ── Shopping list (shared by the whole household) ──

const itemSchema = z.object({
  name: z.string().min(1, "What do you need?").max(60),
  quantity: z.string().max(20).optional(),
});

export async function addShoppingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  const parsed = itemSchema.safeParse({ name: formValue(formData, "name"), quantity: formValue(formData, "quantity") });
  if (!parsed.success) return validationError(parsed.error);
  await db.shoppingItem.create({
    data: { householdId, name: parsed.data.name, quantity: parsed.data.quantity ?? null, category: guessCategory(parsed.data.name) },
  });
  revalidatePath("/", "layout");
  return successState();
}

export async function toggleShoppingAction(itemId: string, done: boolean): Promise<void> {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  await db.shoppingItem.updateMany({ where: { id: itemId, householdId }, data: { done } });
  revalidatePath("/", "layout");
}

export async function clearBoughtAction(): Promise<void> {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  await db.shoppingItem.deleteMany({ where: { householdId, done: true } });
  revalidatePath("/", "layout");
}

/**
 * Puts a meal's ingredients on the shared shopping list: all of them, or just
 * one (`only`). Skips anything already on the list and not bought yet.
 */
export async function addIngredientsAction(mealId: string, only?: string): Promise<void> {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  const meal = await db.mealEntry.findFirst({
    where: { id: mealId, householdId, OR: [{ userId }, { createdById: userId }] },
    select: { ingredients: true },
  });
  if (!meal) return;
  const pending = await db.shoppingItem.findMany({ where: { householdId, done: false }, select: { name: true } });
  const onList = new Set(pending.map((item) => item.name.toLowerCase()));
  const toAdd = readIngredients(meal.ingredients).filter(
    (ingredient) => (!only || ingredient.name === only) && !onList.has(ingredient.name.toLowerCase()),
  );
  if (toAdd.length > 0) {
    await db.shoppingItem.createMany({
      data: toAdd.map((ingredient) => ({ householdId, name: ingredient.name, quantity: ingredient.quantity, category: guessCategory(ingredient.name) })),
    });
  }
  revalidatePath("/", "layout");
}

/**
 * Reuse a week of meals: copies them (as plans) into another week, filling only
 * empty slots. Optionally puts their ingredients on the shopping list.
 */
export async function copyWeekAction(fromMonday: string, toMonday: string, withShopping: boolean): Promise<number> {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  if (!isDayKey(fromMonday) || !isDayKey(toMonday) || fromMonday === toMonday) return 0;
  const slots = [...PLANNER_SLOTS];
  const [source, existing] = await Promise.all([
    db.mealEntry.findMany({
      where: { householdId, userId, slot: { in: slots }, date: { gte: dayKeyToDate(fromMonday), lte: dayKeyToDate(addDays(fromMonday, 6)) } },
      orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    }),
    db.mealEntry.findMany({
      where: { householdId, userId, date: { gte: dayKeyToDate(toMonday), lte: dayKeyToDate(addDays(toMonday, 6)) } },
      select: { date: true, slot: true },
    }),
  ]);
  const taken = new Set(existing.map((m) => slotKey(dateToDayKey(m.date), m.slot)));
  const copies = copyWeek(
    source.map((m) => ({ ...m, date: dateToDayKey(m.date) })),
    fromMonday,
    toMonday,
    taken,
  );
  if (copies.length === 0) return 0;
  await db.mealEntry.createMany({
    data: copies.map((m) => ({
      householdId,
      userId,
      createdById: userId,
      date: dayKeyToDate(m.date),
      slot: m.slot,
      foodId: m.foodId,
      name: m.name,
      grams: m.grams,
      kcal: m.kcal,
      eaten: false, // a reused meal is a plan until you tick it
      time: m.time,
      ingredients: m.ingredients ?? undefined,
    })),
  });

  if (withShopping) {
    const pending = await db.shoppingItem.findMany({ where: { householdId, done: false }, select: { name: true } });
    const onList = new Set(pending.map((item) => item.name.toLowerCase()));
    const toAdd = copies.flatMap((m) => readIngredients(m.ingredients)).filter((ingredient) => {
      const key = ingredient.name.toLowerCase();
      if (onList.has(key)) return false;
      onList.add(key);
      return true;
    });
    if (toAdd.length > 0) {
      await db.shoppingItem.createMany({
        data: toAdd.map((ingredient) => ({ householdId, name: ingredient.name, quantity: ingredient.quantity, category: guessCategory(ingredient.name) })),
      });
    }
  }
  revalidatePath("/", "layout");
  return copies.length;
}
