import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Screen } from "@/components/ui/screen";
import { activitiesByDay, summarize } from "@/features/move/colors";
import { listMoves } from "@/features/move/queries";
import { formatAmount } from "@/features/move/stats";
import { addDays, addMonths, daysInMonth, firstDayOfMonth, formatMonth, isMonthKey, lastDayOfMonth, monthOf, weekdayLabels, weekdayOf } from "@/lib/dates";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Monthly recap" };

// Monday-first month grid: every day shows a colored dot per activity done,
// and below, a recap of each activity for the month.
export default async function MoveCalendarPage({ searchParams }: PageProps<"/move/calendar">) {
  const userId = await requireUserId();
  const today = await userToday(userId);
  const { month: param } = await searchParams;
  if (param !== undefined && (typeof param !== "string" || !isMonthKey(param))) notFound();
  const month = param ?? monthOf(today);

  const first = firstDayOfMonth(month);
  const entries = await listMoves(userId, first, lastDayOfMonth(month));
  const byDay = activitiesByDay(entries);
  const recap = summarize(entries);

  const leadingBlanks = (weekdayOf(first) + 6) % 7; // Monday = 0
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => addDays(first, i));
  const hrefFor = (m: string) => (m === monthOf(today) ? "/move/calendar" : `/move/calendar?month=${m}`);

  return (
    <Screen>
      <div className="flex items-center justify-between">
        <Link href={hrefFor(addMonths(month, -1))} aria-label="Previous month" className="flex size-10 items-center justify-center text-ink-soft">
          <ChevronLeft className="size-6" />
        </Link>
        <h1 className="text-[17px] font-semibold">{formatMonth(month)}</h1>
        <div className="flex">
          <Link href={hrefFor(addMonths(month, 1))} aria-label="Next month" className="flex size-10 items-center justify-center text-ink-soft">
            <ChevronRight className="size-6" />
          </Link>
          <Link href="/move" aria-label="Close" className="flex size-10 items-center justify-center text-ink-soft">
            <X className="size-5" />
          </Link>
        </div>
      </div>

      <div className="mt-4 text-center">
        <p className="hero-number text-[76px]">{byDay.size}</p>
        <p className="mt-3 text-[15px] font-medium text-ink-soft">{byDay.size === 1 ? "day moved" : "days moved"}</p>
      </div>

      <div className="mt-8 grid grid-cols-7 gap-y-1.5 text-center">
        {weekdayLabels(1).map((label) => (
          <span key={label} className="text-[12px] text-ink-soft">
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
              <span className={`flex size-8 items-center justify-center rounded-full text-[14px] tabular ${day === today ? "font-semibold ring-2 ring-[var(--accent)]" : day > today ? "text-ink-faint" : ""}`}>
                {Number(day.slice(8))}
              </span>
              <span className="flex h-1.5 gap-0.5">
                {done.slice(0, 3).map((activity) => (
                  <span key={activity} className="size-1.5 rounded-full" style={{ background: recap.find((r) => r.activity === activity)?.color }} />
                ))}
              </span>
            </div>
          );
        })}
      </div>

      <ul className="no-scrollbar mt-6 flex min-h-0 flex-1 flex-col overflow-y-auto">
        {recap.map((item) => (
          <li key={item.activity} className="flex items-center gap-3 border-b border-black/8 py-3">
            <span className="size-3 rounded-full" style={{ background: item.color }} />
            <span className="flex-1 text-[16px] font-medium capitalize">{item.activity}</span>
            <span className="text-[15px] text-ink-soft">
              {item.totals.map((t) => formatAmount(t.amount, t.unit)).join(" · ")}
              {item.totals.length > 0 && " · "}
              {item.days} {item.days === 1 ? "day" : "days"}
            </span>
          </li>
        ))}
        {recap.length === 0 && <li className="m-auto text-[15px] text-ink-soft">Nothing this month yet.</li>}
      </ul>
    </Screen>
  );
}
