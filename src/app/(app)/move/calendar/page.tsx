import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Paper, Star } from "@/components/ui/paper";
import { PageHeader, Screen } from "@/components/ui/screen";
import { SegmentedLinks } from "@/components/ui/segmented-links";
import { activitiesByDay, colorFor } from "@/features/move/colors";
import { firstMoveDay, listMoves } from "@/features/move/queries";
import { bestStreak, favouriteActivity } from "@/features/move/stats";
import { addDays, addMonths, daysInMonth, firstDayOfMonth, formatDay, formatMonth, isMonthKey, lastDayOfMonth, monthOf, weekdayLabels, weekdayOf } from "@/lib/dates";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Activity calendar" };

// A month of movement: one little colored square per activity on each day.
export default async function MoveCalendarPage({ searchParams }: PageProps<"/move/calendar">) {
  const userId = await requireUserId();
  const today = await userToday(userId);
  const { month: param } = await searchParams;
  if (param !== undefined && (typeof param !== "string" || !isMonthKey(param))) notFound();
  const month = param ?? monthOf(today);
  const current = monthOf(today);

  const first = firstDayOfMonth(month);
  const [all, since] = await Promise.all([listMoves(userId, first, lastDayOfMonth(month)), firstMoveDay(userId)]);
  const entries = all.filter((entry) => entry.done);
  const byDay = activitiesByDay(entries);
  const favourite = favouriteActivity(entries);
  const streak = bestStreak(byDay.keys());

  const leadingBlanks = (weekdayOf(first) + 6) % 7; // Monday = 0
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => addDays(first, i));
  const hrefFor = (m: string) => (m === current ? "/move/calendar" : `/move/calendar?month=${m}`);
  const lastThree = [addMonths(current, -2), addMonths(current, -1), current];

  return (
    <Screen>
      <Link href="/move" aria-label="Back to movement" className="icon-btn flex size-12 items-center justify-center">
        <ChevronLeft className="size-5" />
      </Link>
      <div className="mt-4">
        <PageHeader eyebrow={since ? `tracking since ${formatDay(since, { day: "numeric", month: "short", year: "numeric" })}` : "start tracking"} title="activity calendar." />
      </div>

      <div className="mt-5">
        <SegmentedLinks
          items={lastThree.map((m) => ({ href: hrefFor(m), label: formatMonth(m).split(" ")[0].slice(0, 3).toLowerCase(), active: m === month }))}
        />
      </div>

      <Paper tape="top" className="mt-5 px-3 pt-5 pb-4">
        <div className="flex items-center justify-between px-1">
          <Link href={hrefFor(addMonths(month, -1))} aria-label="Previous month" className="flex size-9 items-center justify-center">
            <ChevronLeft className="size-5" />
          </Link>
          <h2 className="title text-[20px]">{formatMonth(month).toLowerCase()}</h2>
          <Link href={hrefFor(addMonths(month, 1))} aria-label="Next month" className={`flex size-9 items-center justify-center ${month >= current ? "pointer-events-none opacity-30" : ""}`}>
            <ChevronRight className="size-5" />
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-y-2 text-center">
          {weekdayLabels(1).map((label, i) => (
            <span key={`${label}-${i}`} className="font-mono text-[11px] text-ink-soft">
              {label.slice(0, 1)}
            </span>
          ))}
          {Array.from({ length: leadingBlanks }, (_, i) => (
            <span key={`blank-${i}`} />
          ))}
          {days.map((day) => {
            const done = byDay.get(day) ?? [];
            return (
              <div key={day} className="flex flex-col items-center gap-1" aria-label={`${day}: ${done.join(", ") || "nothing"}`}>
                <span
                  className={`flex size-9 items-center justify-center rounded-full text-[16px] tabular ${done.length ? "font-bold" : "text-ink-faint"} ${day === today ? "ring-2 ring-terracotta" : ""}`}
                >
                  {Number(day.slice(8))}
                </span>
                <span className="flex h-[7px] gap-[3px]">
                  {done.slice(0, 3).map((activity) => (
                    <span key={activity} className="size-[7px]" style={{ background: colorFor(activity) }} />
                  ))}
                </span>
              </div>
            );
          })}
        </div>
      </Paper>

      <div className="mt-4 grid grid-cols-3 gap-3">
        {[
          { value: String(byDay.size), label: "active days" },
          { value: favourite ?? "—", label: "favourite" },
          { value: String(streak), label: "best streak" },
        ].map((stat) => (
          <Paper key={stat.label} className="px-3.5 py-3.5">
            <p className="title truncate text-[24px] lowercase">{stat.value}</p>
            <p className="label-mono mt-1 text-[10px]">{stat.label}</p>
          </Paper>
        ))}
      </div>

      <p className="hand mt-5 flex items-center gap-2 text-[24px]">
        {byDay.size > 0 ? `${byDay.size} active days — look at you!` : "a fresh month, no pressure"}
        <Star className="size-8 rotate-12" />
      </p>
    </Screen>
  );
}
