import "server-only";
import { normalizeAvatar } from "@/features/avatar/sprite";
import { db } from "@/lib/db";
import { addDays, type DayKey, dateToDayKey, startOfWeek } from "@/lib/dates";
import { avatarMessage, currentStreak, levelFor } from "./progress";

/** Everything the home card needs: avatar, level, streak and this week's logged days. */
export async function getProgress(userId: string, today: DayKey) {
  const [settings, meals, weights, moves] = await Promise.all([
    db.userSettings.findUnique({ where: { userId } }),
    db.mealEntry.findMany({ where: { userId, eaten: true }, select: { date: true }, distinct: ["date"] }),
    db.weightEntry.findMany({ where: { userId }, select: { date: true } }),
    db.moveEntry.findMany({ where: { userId }, select: { date: true }, distinct: ["date"] }),
  ]);

  const days = new Set([...meals, ...weights, ...moves].map((row) => dateToDayKey(row.date)));
  const movedDays = new Set(moves.map((row) => dateToDayKey(row.date)));
  const monday = startOfWeek(today, 1);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const streak = currentStreak(days, today);

  return {
    avatar: normalizeAvatar({
      body: settings?.avatarBody,
      skin: settings?.avatarSkin,
      face: settings?.avatarFace,
      hair: settings?.avatarHair,
      clothes: settings?.avatarClothes,
    }),
    streak,
    ...levelFor(days.size),
    week: week.map((day) => ({ day, logged: days.has(day), isToday: day === today, future: day > today })),
    message: avatarMessage(streak, days.has(today), week.filter((d) => movedDays.has(d)).length),
  };
}
