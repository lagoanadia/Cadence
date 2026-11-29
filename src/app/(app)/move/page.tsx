import { CalendarDays } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Paper } from "@/components/ui/paper";
import { PageHeader, Screen } from "@/components/ui/screen";
import { activitiesByDay, colorFor } from "@/features/move/colors";
import { MoveEntry } from "@/features/move/move-entry";
import { MoveForm } from "@/features/move/move-form";
import { listMoves, recentActivities } from "@/features/move/queries";
import { formatAmount, movedDays, todayHeadline } from "@/features/move/stats";
import { addDays, firstDayOfMonth, formatDay, monthOf, startOfWeek } from "@/lib/dates";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Move" };

export default async function MovePage() {
  const userId = await requireUserId();
  const today = await userToday(userId);
  const monday = startOfWeek(today, 1);
  const from = [firstDayOfMonth(monthOf(today)), monday].sort()[0];
  const [entries, activities] = await Promise.all([listMoves(userId, from, today), recentActivities(userId)]);

  const moved = movedDays(entries);
  const monthCount = [...moved].filter((d) => d >= firstDayOfMonth(monthOf(today))).length;
  const todayEntries = entries.filter((e) => e.date === today);
  const headline = todayHeadline(todayEntries);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const byDay = activitiesByDay(entries);

  return (
    <Screen>
      <PageHeader eyebrow={`${formatDay(today, { month: "long" })} · ${monthCount} ${monthCount === 1 ? "day" : "days"} moved`} title="move.">
        <Link href="/move/calendar" aria-label="Monthly recap" className="icon-btn flex size-12 items-center justify-center">
          <CalendarDays className="size-5" strokeWidth={1.8} />
        </Link>
      </PageHeader>

      <Paper corner="lunch" tape="top" className="mt-6 px-5 pt-7 pb-5">
        <div className="flex items-center gap-3">
          <span className="title text-[56px] tabular">{headline.value}</span>
          <p className="text-[17px] font-semibold leading-tight">{headline.label}</p>
        </div>
        <div className="mt-5 flex justify-between">
          {week.map((day) => (
            <div key={day} className="flex flex-col items-center gap-2">
              <span className="font-mono text-[11px] text-ink-soft">{formatDay(day, { weekday: "narrow" })}</span>
              <span
                aria-label={`${formatDay(day, { weekday: "long" })}: ${byDay.get(day)?.join(", ") ?? "nothing yet"}`}
                // One slice of color per activity that day
                style={byDay.has(day) ? { background: `conic-gradient(${stripes(byDay.get(day) ?? [])})` } : undefined}
                className={`size-9 rounded-full ${byDay.has(day) ? "" : day === today ? "border-2 border-dashed border-terracotta" : "border-2 border-dashed border-ink-faint"} ${day > today ? "opacity-40" : ""}`}
              />
            </div>
          ))}
        </div>
      </Paper>

      {todayEntries.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {todayEntries.map((entry) => (
            <MoveEntry key={entry.id} id={entry.id} activity={entry.activity} amount={formatAmount(entry.amount, entry.unit)} />
          ))}
        </ul>
      )}
      {todayEntries.length === 0 && <p className="hand mt-4 text-[22px]">anything counts. even a little walk!</p>}

      <div className="mt-auto pt-6">
        <MoveForm activities={activities} date={today} />
      </div>
    </Screen>
  );
}

/** conic-gradient stops: equal slices, one color per activity. */
function stripes(activities: string[]): string {
  const size = 100 / activities.length;
  return activities.map((a, i) => `${colorFor(a)} ${i * size}% ${(i + 1) * size}%`).join(", ");
}
