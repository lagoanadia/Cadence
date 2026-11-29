import "server-only";
import { db } from "@/lib/db";
import { type DayKey, dateToDayKey, dayKeyToDate } from "@/lib/dates";

export async function listMoves(userId: string, from: DayKey, to: DayKey) {
  const rows = await db.moveEntry.findMany({
    where: { userId, date: { gte: dayKeyToDate(from), lte: dayKeyToDate(to) } },
    orderBy: [{ time: "asc" }, { createdAt: "asc" }],
    select: { id: true, date: true, activity: true, amount: true, unit: true, time: true, done: true },
  });
  return rows.map((row) => ({ ...row, date: dateToDayKey(row.date) }));
}

/** The user's own activities, most used first, so logging is one tap. */
export async function recentActivities(userId: string): Promise<string[]> {
  const rows = await db.moveEntry.groupBy({
    by: ["activity"],
    where: { userId },
    _count: { activity: true },
    orderBy: { _count: { activity: "desc" } },
    take: 6,
  });
  return rows.map((row) => row.activity);
}

/** The first day this user ever logged movement ("tracking since …"). */
export async function firstMoveDay(userId: string): Promise<string | null> {
  const first = await db.moveEntry.findFirst({ where: { userId }, orderBy: { date: "asc" }, select: { date: true } });
  return first ? dateToDayKey(first.date) : null;
}

/** Every day with DONE movement, for the best streak. */
export async function allMovedDays(userId: string): Promise<string[]> {
  const rows = await db.moveEntry.findMany({ where: { userId, done: true }, select: { date: true }, distinct: ["date"] });
  return rows.map((row) => dateToDayKey(row.date));
}
