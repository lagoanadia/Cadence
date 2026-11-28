import { CalendarDays } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Screen } from "@/components/ui/screen";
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
      <div className="flex items-center justify-between">
        <h1 className="text-[17px] font-semibold">{formatDay(today, { month: "long" })}</h1>
        <Link href="/move/calendar" aria-label="Monthly recap" className="flex items-center gap-2 text-[15px] text-ink-soft">
          {monthCount} {monthCount === 1 ? "day" : "days"}
          <CalendarDays className="size-5 text-ink" />
        </Link>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center py-4 text-center">
        <p className="hero-number text-[76px]">{headline.value}</p>
        <p className="mt-3 text-[15px] font-medium text-ink-soft">{headline.label}</p>
        <div className="mt-6 flex w-full justify-between px-1">
          {week.map((day) => (
            <div key={day} className="flex w-10 flex-col items-center gap-1.5">
              <span className={`text-[13px] ${day === today ? "font-semibold" : "text-ink-soft"}`}>{formatDay(day, { weekday: "narrow" })}</span>
              <span
                aria-label={`${formatDay(day, { weekday: "long" })}: ${byDay.get(day)?.join(", ") ?? "nothing yet"}`}
                // One slice of color per activity that day
                style={byDay.has(day) ? { background: `conic-gradient(${stripes(byDay.get(day) ?? [])})` } : undefined}
                className={`size-9 rounded-full ${byDay.has(day) ? "shadow-[0_4px_12px_rgba(60,140,50,0.3)]" : day > today ? "bg-black/5" : "bg-black/10"} ${day === today ? "ring-2 ring-[var(--accent)] ring-offset-2" : ""}`}
              />
            </div>
          ))}
        </div>
        {todayEntries.length > 0 && (
          <ul className="mt-5 flex flex-wrap justify-center gap-2">
            {todayEntries.map((entry) => (
              <MoveEntry key={entry.id} id={entry.id} activity={entry.activity} amount={formatAmount(entry.amount, entry.unit)} />
            ))}
          </ul>
        )}
      </div>

      <MoveForm activities={activities} date={today} />
    </Screen>
  );
}

/** conic-gradient stops: equal slices, one color per activity. */
function stripes(activities: string[]): string {
  const size = 100 / activities.length;
  return activities.map((a, i) => `${colorFor(a)} ${i * size}% ${(i + 1) * size}%`).join(", ");
}
