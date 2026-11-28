import type { Metadata } from "next";
import { Screen } from "@/components/ui/screen";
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

  return (
    <Screen>
      <div className="flex items-center justify-between">
        <h1 className="text-[17px] font-semibold">{formatDay(today, { month: "long" })}</h1>
        <span className="text-[15px] text-ink-soft">
          {monthCount} {monthCount === 1 ? "day" : "days"} moved
        </span>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center py-4 text-center">
        <p className="hero-number text-[104px]">{headline.value}</p>
        <p className="mt-2 text-[17px] font-medium">{headline.label}</p>
        <div className="mt-6 flex w-full justify-between px-1">
          {week.map((day) => (
            <div key={day} className="flex w-10 flex-col items-center gap-1.5">
              <span className={`text-[13px] ${day === today ? "font-semibold" : "text-ink-soft"}`}>{formatDay(day, { weekday: "narrow" })}</span>
              <span
                aria-label={`${formatDay(day, { weekday: "long" })}: ${moved.has(day) ? "moved" : "not yet"}`}
                className={`size-9 rounded-full ${moved.has(day) ? "accent-glow" : day > today ? "bg-white/8" : "bg-white/18"} ${day === today ? "ring-2 ring-white/60" : ""}`}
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
