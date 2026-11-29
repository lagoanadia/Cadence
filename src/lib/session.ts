import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

/**
 * The ONLY way the app finds out who the current user is.
 * The id comes from the encrypted session cookie, never from the browser's
 * form data, so nobody can pretend to be another user.
 */
export async function requireUserId(): Promise<string> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  return userId;
}

export type UserSettingsData = {
  timezone: string;
  kcalGoal: number;
  weightGoalTenths: number | null;
  mealMode: "simple" | "kcal";
  partnerKcal: boolean;
};

export async function getUserSettings(userId: string): Promise<UserSettingsData> {
  const settings = await db.userSettings.findUnique({ where: { userId } });
  return {
    timezone: settings?.timezone ?? "Europe/Madrid",
    kcalGoal: settings?.kcalGoal ?? 1800,
    weightGoalTenths: settings?.weightGoalTenths ?? null,
    mealMode: settings?.mealMode === "kcal" ? "kcal" : "simple",
    partnerKcal: settings?.partnerKcal ?? false,
  };
}
