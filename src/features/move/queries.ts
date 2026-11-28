import "server-only";
import { db } from "@/lib/db";
import { type DayKey, dateToDayKey, dayKeyToDate } from "@/lib/dates";

export async function listMoves(userId: string, from: DayKey, to: DayKey) {
  const rows = await db.moveEntry.findMany({
    where: { userId, date: { gte: dayKeyToDate(from), lte: dayKeyToDate(to) } },
    orderBy: { createdAt: "asc" },
    select: { id: true, date: true, activity: true, amount: true, unit: true },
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
