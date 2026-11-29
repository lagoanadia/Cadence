import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Paper } from "@/components/ui/paper";
import { PageHeader, Screen } from "@/components/ui/screen";
import { colorFor } from "@/features/move/colors";
import { MoveEntry } from "@/features/move/move-entry";
import { listMoves, recentActivities } from "@/features/move/queries";
import { formatAmount } from "@/features/move/stats";
import { addDays, formatDay, isDayKey, startOfWeek } from "@/lib/dates";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Movement" };

export default async function MovePage({ searchParams }: PageProps<"/move">) {
  const userId = await requireUserId();
  const today = await userToday(userId);
  const { date } = await searchParams;
  if (date !== undefined && (typeof date !== "string" || !isDayKey(date))) notFound();
  const day = date ?? today;

  const monday = startOfWeek(day, 1);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const [entries, activities] = await Promise.all([listMoves(userId, monday, week[6]), recentActivities(userId)]);

  // Per day: the activities, each marked done or only planned
  const byDay = new Map<string, { activity: string; done: boolean }[]>();
  for (const entry of entries) {
    const list = byDay.get(entry.date) ?? [];
    const existing = list.find((item) => item.activity === entry.activity);
    if (existing) existing.done ||= entry.done;
    else list.push({ activity: entry.activity, done: entry.done });
    byDay.set(entry.date, list);
  }
  const activeDays = week.filter((d) => byDay.get(d)?.some((item) => item.done)).length;
  const dayEntries = entries.filter((e) => e.date === day);
  const href = (d: string) => (d === today ? "/move" : `/move?date=${d}`);

  return (
    <Screen>
      <PageHeader eyebrow={`${formatDay(monday, { day: "numeric" })}-${formatDay(week[6], { day: "numeric", month: "short" })}`} title="movement.">
        <Link href="/move/calendar" aria-label="Activity calendar" className="icon-btn flex size-12 items-center justify-center">
          <CalendarDays className="size-5" strokeWidth={1.8} />
        </Link>
      </PageHeader>

      <Paper tape="top" className="mt-6 px-4 pt-5 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Link href={href(addDays(monday, -7))} aria-label="Previous week" className="flex size-8 items-center justify-center">
              <ChevronLeft className="size-5" />
            </Link>
            <span className="text-[17px] font-semibold">{monday === startOfWeek(today, 1) ? "this week" : `week of ${formatDay(monday, { day: "numeric", month: "short" })}`}</span>
            <Link href={href(addDays(monday, 7))} aria-label="Next week" className="flex size-8 items-center justify-center">
              <ChevronRight className="size-5" />
            </Link>
          </div>
          <span className="label-mono">{activeDays} active days</span>
        </div>
        <div className="mt-3 flex justify-between">
          {week.map((d) => (
            <Link key={d} href={href(d)} aria-current={d === day ? "date" : undefined} className="flex w-10 flex-col items-center gap-1.5">
              <span className="font-mono text-[11px] text-ink-soft">{formatDay(d, { weekday: "narrow" })}</span>
              <span className={`flex size-10 items-center justify-center rounded-full text-[17px] font-semibold tabular ${d === day ? "bg-terracotta text-white" : ""}`}>
                {Number(d.slice(8))}
              </span>
              <span className="flex w-full flex-col gap-[3px]">
                {(byDay.get(d) ?? []).slice(0, 3).map((item) => (
                  <span
                    key={item.activity}
                    className="h-[6px] w-full"
                    style={item.done ? { background: colorFor(item.activity) } : { border: `1.5px dashed ${colorFor(item.activity)}` }}
                  />
                ))}
                {!byDay.has(d) && <span className="h-[6px] w-full bg-line" />}
              </span>
            </Link>
          ))}
        </div>
      </Paper>

      <h2 className="title mt-6 text-[22px]">your movements</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {activities.map((activity) => (
          <Link
            key={activity}
            href={`/move/add?date=${day}&activity=${encodeURIComponent(activity)}`}
            className="flex items-center gap-2 rounded-full border-2 px-3.5 py-1.5 font-mono text-[12px] tracking-[0.08em] uppercase"
            style={{ borderColor: colorFor(activity), background: `color-mix(in srgb, ${colorFor(activity)} 14%, white)` }}
          >
            <span className="size-2 rounded-full" style={{ background: colorFor(activity) }} />
            {activity}
          </Link>
        ))}
        <Link href={`/move/add?date=${day}`} className="flex items-center gap-1.5 rounded-full border-2 border-dashed border-ink px-3.5 py-1.5 font-mono text-[12px] tracking-[0.08em] uppercase">
          <Plus className="size-3.5" /> new
        </Link>
      </div>

      <h2 className="title mt-6 text-[22px]">{formatDay(day, { weekday: "long", day: "numeric" }).toLowerCase()}</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {dayEntries.map((entry) => (
          <MoveEntry
            key={entry.id}
            id={entry.id}
            activity={entry.activity}
            done={entry.done}
            detail={[formatAmount(entry.amount, entry.unit), entry.time].filter(Boolean).join(" · ")}
          />
        ))}
        {dayEntries.length === 0 && <li className="hand text-[22px]">anything counts. even a little walk!</li>}
      </ul>

      <div className="mt-auto flex gap-2 pt-6">
        <Link href={`/move/add?date=${day}&plan=1`} className="flex h-[52px] items-center gap-2 border-2 border-ink bg-card px-5 text-[16px] font-semibold">
          <CalendarPlus className="size-5" /> plan
        </Link>
        <Link href={`/move/add?date=${day}`} className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-[3px] bg-ink text-[16px] font-semibold text-on-ink">
          <Plus className="size-5" /> track movement
        </Link>
      </div>
    </Screen>
  );
}
