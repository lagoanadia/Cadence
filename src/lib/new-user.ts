import { randomAvatar } from "@/features/avatar/figure";
import { db } from "@/lib/db";
import { createHousehold } from "@/lib/household";

/**
 * Gives a brand-new user their settings and their own household.
 * Called after email sign-up and when Auth.js creates a user from Google/GitHub.
 * Safe to run more than once.
 */
export async function setupNewUser(userId: string): Promise<void> {
  // Everyone starts with a random avatar; they can change it in the editor
  await db.userSettings.upsert({ where: { userId }, create: { userId, avatar: randomAvatar() }, update: {} });
  const user = await db.user.findUnique({ where: { id: userId }, select: { householdId: true } });
  if (!user?.householdId) {
    const household = await createHousehold();
    await db.user.update({ where: { id: userId }, data: { householdId: household.id } });
  }
}
