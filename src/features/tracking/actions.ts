"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { normalizeAvatar } from "@/features/avatar/figure";
import { parseKg } from "@/features/weight/weight";
import { db } from "@/lib/db";
import { dayKeyToDate, isDayKey } from "@/lib/dates";
import { errorState, type FormState, formValue, successState, validationError } from "@/lib/form";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

// Personal tracking: weight, movement, avatar. Always scoped to the session user.

export async function saveWeightAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const kgTenths = parseKg(formValue(formData, "kg") ?? "");
  if (kgTenths === null) return { status: "error", fieldErrors: { kg: ["Write it like 117.4"] }, message: "Check the weight." };
  const date = dayKeyToDate(await userToday(userId));
  // One weight per day: weighing again today just corrects it
  await db.weightEntry.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, kgTenths },
    update: { kgTenths },
  });
  revalidatePath("/", "layout");
  return successState("Saved");
}

const moveSchema = z.object({
  activity: z.string().min(1, "What did you do?").max(40),
  amount: z.coerce.number().int().min(1).max(100_000).optional(),
  unit: z.string().max(12).optional(),
  date: z.string().refine(isDayKey, "Invalid date"),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM").optional(),
  planned: z.enum(["true", "false"]).optional(),
});

export async function logMoveAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const parsed = moveSchema.safeParse({
    activity: formValue(formData, "activity"),
    amount: formValue(formData, "amount"),
    unit: formValue(formData, "unit"),
    date: formValue(formData, "date") ?? (await userToday(userId)),
    time: formValue(formData, "time"),
    planned: formValue(formData, "planned"),
  });
  if (!parsed.success) return validationError(parsed.error);
  const { activity, amount, unit, date, time, planned } = parsed.data;
  await db.moveEntry.create({
    data: {
      userId,
      date: dayKeyToDate(date),
      activity: activity.trim().toLowerCase(),
      amount: amount ?? null,
      unit: amount !== undefined ? (unit?.trim().toLowerCase() ?? null) : null,
      time: time ?? null,
      done: planned !== "true",
    },
  });
  revalidatePath("/", "layout");
  return successState(planned === "true" ? "Planned" : "Counted");
}

/** Planned → done (or back). Only your own entries. */
export async function toggleMoveDoneAction(entryId: string, done: boolean): Promise<void> {
  const userId = await requireUserId();
  await db.moveEntry.updateMany({ where: { id: entryId, userId }, data: { done } });
  revalidatePath("/", "layout");
}

export async function deleteMoveAction(entryId: string): Promise<void> {
  const userId = await requireUserId();
  await db.moveEntry.deleteMany({ where: { id: entryId, userId } });
  revalidatePath("/", "layout");
}

export async function saveAvatarAction(config: unknown): Promise<void> {
  const userId = await requireUserId();
  // normalizeAvatar keeps only known parts with in-range indexes: the browser can't store anything else
  const avatar = normalizeAvatar(config);
  await db.userSettings.upsert({ where: { userId }, create: { userId, avatar }, update: { avatar } });
  revalidatePath("/", "layout");
}

// ── Settings ──

const goalsSchema = z.object({
  kcalGoal: z.coerce.number().int().min(800, "At least 800").max(6000, "At most 6000"),
  weightGoal: z.string().optional(),
});

/** Daily kcal goal and an optional goal weight. Both chosen by the user, never suggested. */
export async function saveGoalsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const parsed = goalsSchema.safeParse({ kcalGoal: formValue(formData, "kcalGoal"), weightGoal: formValue(formData, "weightGoal") });
  if (!parsed.success) return validationError(parsed.error);
  const weightGoalTenths = parsed.data.weightGoal ? parseKg(parsed.data.weightGoal) : null;
  if (parsed.data.weightGoal && weightGoalTenths === null) {
    return { status: "error", message: "Check the goal weight.", fieldErrors: { weightGoal: ["Write it like 64 or 64.5"] } };
  }
  const data = { kcalGoal: parsed.data.kcalGoal, weightGoalTenths };
  await db.userSettings.upsert({ where: { userId }, create: { userId, ...data }, update: data });
  revalidatePath("/", "layout");
  return successState("Saved");
}

/** "simple" = just tick meals off; "kcal" = also count them against the goal. */
export async function setMealModeAction(mode: string): Promise<void> {
  const userId = await requireUserId();
  const mealMode = mode === "kcal" ? "kcal" : "simple";
  await db.userSettings.upsert({ where: { userId }, create: { userId, mealMode }, update: { mealMode } });
  revalidatePath("/", "layout");
}

/** How your partner sees the meals you plan for them: with kcal, or simple (no kcal). */
export async function setPartnerKcalAction(partnerKcal: boolean): Promise<void> {
  const userId = await requireUserId();
  await db.userSettings.upsert({ where: { userId }, create: { userId, partnerKcal }, update: { partnerKcal } });
  revalidatePath("/", "layout");
}

const timezoneSchema = z.string().refine((tz) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}, "Unknown timezone");

const profileSchema = z.object({
  name: z.string().min(1, "Tell us your name").max(60),
  timezone: timezoneSchema,
});

export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const parsed = profileSchema.safeParse({ name: formValue(formData, "name"), timezone: formValue(formData, "timezone") });
  if (!parsed.success) return validationError(parsed.error);
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { name: parsed.data.name } }),
    db.userSettings.upsert({ where: { userId }, create: { userId, timezone: parsed.data.timezone }, update: { timezone: parsed.data.timezone } }),
  ]);
  revalidatePath("/", "layout");
  return successState("Saved");
}

const passwordSchema = z.object({
  current: z.string().optional(),
  next: z.string().min(8, "Use at least 8 characters").max(100),
});

/**
 * Changes (or, for Google/GitHub accounts, sets) the password. The current
 * password is required when one exists, so a borrowed phone can't change it.
 */
export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const parsed = passwordSchema.safeParse({ current: formData.get("current") ?? undefined, next: formData.get("next") });
  if (!parsed.success) return validationError(parsed.error);
  const user = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (user?.passwordHash && !(await bcrypt.compare(parsed.data.current ?? "", user.passwordHash))) {
    return { status: "error", message: "The current password isn't right.", fieldErrors: { current: ["Wrong password"] } };
  }
  await db.user.update({ where: { id: userId }, data: { passwordHash: await bcrypt.hash(parsed.data.next, 12) } });
  return successState("Password changed");
}

/**
 * Joins the partner's household with their invite code. From then on you
 * share foods, meals and the shopping list. Weight and movement stay private.
 */
export async function joinHouseholdAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const code = (formValue(formData, "code") ?? "").toUpperCase().replace(/\s/g, "");
  const household = await db.household.findUnique({ where: { inviteCode: code } });
  if (!household) return errorState("No household with that code.");
  const user = await db.user.findUnique({ where: { id: userId }, select: { householdId: true } });
  if (user?.householdId === household.id) return errorState("You're already in this household.");

  await db.$transaction(async (tx) => {
    // Your own meals move with you, so your history isn't lost
    if (user?.householdId) {
      await tx.mealEntry.updateMany({ where: { householdId: user.householdId, userId }, data: { householdId: household.id, foodId: null } });
    }
    await tx.user.update({ where: { id: userId }, data: { householdId: household.id } });
  });
  revalidatePath("/", "layout");
  return successState("Joined. You now share food and shopping.");
}
