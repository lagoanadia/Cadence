import "server-only";
import { db } from "@/lib/db";
import { type DayKey, todayKey } from "@/lib/dates";
import { createHousehold } from "@/lib/household";
import { getUserSettings } from "@/lib/session";

/** "Today" for this user, in their own timezone. */
export async function userToday(userId: string): Promise<DayKey> {
  const { timezone } = await getUserSettings(userId);
  return todayKey(timezone);
}

/**
 * The household this user shares food with. Every food query filters by it.
 * Users from before households existed get one created the first time.
 */
export async function requireHouseholdId(userId: string): Promise<string> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { householdId: true } });
  if (user?.householdId) return user.householdId;
  const household = await createHousehold();
  await db.user.update({ where: { id: userId }, data: { householdId: household.id } });
  return household.id;
}
