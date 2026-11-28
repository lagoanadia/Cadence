"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { normalizeAvatar } from "@/features/avatar/sprite";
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
});

export async function logMoveAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const parsed = moveSchema.safeParse({
    activity: formValue(formData, "activity"),
    amount: formValue(formData, "amount"),
    unit: formValue(formData, "unit"),
    date: formValue(formData, "date") ?? (await userToday(userId)),
  });
  if (!parsed.success) return validationError(parsed.error);
  const { activity, amount, unit, date } = parsed.data;
  await db.moveEntry.create({
    data: {
      userId,
      date: dayKeyToDate(date),
      activity: activity.trim().toLowerCase(),
      amount: amount ?? null,
      unit: amount !== undefined ? (unit?.trim().toLowerCase() ?? null) : null,
    },
  });
  revalidatePath("/", "layout");
  return successState("Counted");
}

export async function deleteMoveAction(entryId: string): Promise<void> {
  const userId = await requireUserId();
  await db.moveEntry.deleteMany({ where: { id: entryId, userId } });
  revalidatePath("/", "layout");
}

export async function saveAvatarAction(config: unknown): Promise<void> {
  const userId = await requireUserId();
  const input = z.record(z.string(), z.unknown()).safeParse(config);
  const avatar = normalizeAvatar(input.success ? input.data : {});
  const data = {
    avatarBody: avatar.body,
    avatarSkin: avatar.skin,
    avatarFace: avatar.face,
    avatarHair: avatar.hair,
    avatarClothes: avatar.clothes,
  };
  await db.userSettings.upsert({ where: { userId }, create: { userId, ...data }, update: data });
  revalidatePath("/", "layout");
}

// ── Settings ──

const settingsSchema = z.object({
  kcalGoal: z.coerce.number().int().min(800, "At least 800").max(6000, "At most 6000"),
  timezone: z.string().refine((tz) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  }, "Unknown timezone"),
});

export async function saveSettingsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const parsed = settingsSchema.safeParse({ kcalGoal: formValue(formData, "kcalGoal"), timezone: formValue(formData, "timezone") });
  if (!parsed.success) return validationError(parsed.error);
  await db.userSettings.upsert({ where: { userId }, create: { userId, ...parsed.data }, update: parsed.data });
  revalidatePath("/", "layout");
  return successState("Saved");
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
