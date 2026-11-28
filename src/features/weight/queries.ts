import "server-only";
import { db } from "@/lib/db";
import { dateToDayKey } from "@/lib/dates";

/** All weigh-ins, oldest first (the chart and "since start" both need the order). */
export async function listWeights(userId: string) {
  const rows = await db.weightEntry.findMany({ where: { userId }, orderBy: { date: "asc" }, select: { date: true, kgTenths: true } });
  return rows.map((row) => ({ date: dateToDayKey(row.date), kgTenths: row.kgTenths }));
}
