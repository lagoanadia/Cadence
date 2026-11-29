import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DOT, SegmentedLinks, Stat } from "@/components/ui/ios";
import { Screen } from "@/components/ui/screen";
import { activitiesByDay, colorFor } from "@/features/move/colors";
import { firstMoveDay, listMoves } from "@/features/move/queries";
import { bestStreak, favouriteActivity } from "@/features/move/stats";
import { addDays, addMonths, daysInMonth, firstDayOfMonth, formatDay, formatMonth, isMonthKey, lastDayOfMonth, monthOf, weekdayLabels, weekdayOf } from "@/lib/dates";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Activity calendar" };

// A month of movement: a dot per activity on each day, and three numbers.
export default async function MoveCalendarPage({ searchParams }: PageProps<"/move/calendar">) {
  const userId = await requireUserId();
  const today = await userToday(userId);
  const { month: param } = await searchParams;
  if (param !== undefined && (typeof param !== "string" || !isMonthKey(param))) notFound();
  const current = monthOf(today);
  const month = param ?? current;

  const first = firstDayOfMonth(month);
  const [all, since] = await Promise.all([listMoves(userId, first, lastDayOfMonth(month)), firstMoveDay(userId)]);
  const entries = all.filter((entry) => entry.done);
  const byDay = activitiesByDay(entries);
  const favourite = favouriteActivity(entries);
  const leadingBlanks = (weekdayOf(first) + 6) % 7; // Monday = 0
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => addDays(first, i));
  const hrefFor = (m: string) => (m === current ? "/move/calendar" : `/move/calendar?month=${m}`);
  const lastThree = [addMonths(current, -2), addMonths(current, -1), current];

  return (
    <Screen
      title={formatMonth(month).split(" ")[0]}
      subtitle={since ? `Tracking since ${formatDay(since, { day: "numeric", month: "short" })}` : "Nothing tracked yet"}
      nav={{ back: { href: "/move", label: "Move" } }}
    >
      <SegmentedLinks items={lastThree.map((m) => ({ href: hrefFor(m), label: formatMonth(m).slice(0, 3), active: m === month }))} />

      <div className="card grid grid-cols-7 gap-y-1 px-2 py-2.5 text-center">
        {weekdayLabels(1).map((label, i) => (
          <span key={`${label}-${i}`} className="text-[12px] text-soft">
            {label.slice(0, 1)}
          </span>
        ))}
        {Array.from({ length: leadingBlanks }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {days.map((day) => {
          const done = byDay.get(day) ?? [];
          return (
            <div key={day} className="flex h-9 flex-col items-center gap-0.5" aria-label={`${day}: ${done.join(", ") || "nothing"}`}>
              <span
                className={`flex size-[26px] items-center justify-center rounded-full text-[15px] tabular ${day === today ? "bg-tint font-semibold text-white" : day > today ? "text-faint" : ""}`}
              >
                {Number(day.slice(8))}
              </span>
              <span className="flex h-[5px] gap-[2px]">
                {done.slice(0, 3).map((activity) => (
                  <span key={activity} className="size-[5px] rounded-full" style={{ background: DOT[colorFor(activity)] }} />
                ))}
              </span>
            </div>
          );
        })}
      </div>

      <div className="card flex">
        <Stat value={String(byDay.size)} label="active days" />
        <Stat value={favourite ? favourite[0].toUpperCase() + favourite.slice(1) : "—"} label="favourite" />
        <Stat value={String(bestStreak(byDay.keys()))} label="best streak" />
      </div>
    </Screen>
  );
}
