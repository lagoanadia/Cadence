import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DOT, Tag } from "@/components/ui/ios";
import { Screen } from "@/components/ui/screen";
import { colorFor } from "@/features/move/colors";
import { MoveEntry } from "@/features/move/move-entry";
import { listMoves, recentActivities } from "@/features/move/queries";
import { formatAmount } from "@/features/move/stats";
import { addDays, formatDay, isDayKey, startOfWeek } from "@/lib/dates";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Movimiento" };

export default async function MovePage({ searchParams }: PageProps<"/move">) {
  const userId = await requireUserId();
  const today = await userToday(userId);
  const { date } = await searchParams;
  if (date !== undefined && (typeof date !== "string" || !isDayKey(date))) notFound();
  const day = date ?? today;

  const monday = startOfWeek(day, 1);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const [entries, activities] = await Promise.all([listMoves(userId, monday, week[6]), recentActivities(userId)]);

  const doneByDay = new Map<string, string[]>();
  for (const entry of entries.filter((e) => e.done)) {
    const list = doneByDay.get(entry.date) ?? [];
    if (!list.includes(entry.activity)) list.push(entry.activity);
    doneByDay.set(entry.date, list);
  }
  const dayEntries = entries.filter((e) => e.date === day);
  const href = (d: string) => (d === today ? "/move" : `/move?date=${d}`);

  return (
    <Screen
      title="Movimiento"
      subtitle={`${doneByDay.size} ${doneByDay.size === 1 ? "día activo" : "días activos"} ${monday === startOfWeek(today, 1) ? "esta semana" : `semana del ${formatDay(monday, { day: "numeric", month: "short" })}`}`}
      nav={{
        left: (
          <Link href="/move/calendar" aria-label="Calendario de actividad">
            <CalendarDays className="size-[22px]" />
          </Link>
        ),
        right: (
          <Link href={`/move/add?date=${day}`} aria-label="Apuntar movimiento">
            <Plus className="size-6" />
          </Link>
        ),
      }}
    >
      <div className="card flex items-center px-1 py-2.5">
        <Link href={href(addDays(monday, -7))} aria-label="Semana anterior" className="px-1 text-soft">
          <ChevronLeft className="size-5" />
        </Link>
        <div className="flex flex-1 justify-between">
          {week.map((d) => (
            <Link key={d} href={href(d)} aria-current={d === day ? "date" : undefined} className="flex w-[38px] flex-col items-center gap-1 text-[12px] text-soft">
              {formatDay(d, { weekday: "narrow" })}
              <span className={`flex size-8 items-center justify-center rounded-full text-[16px] font-semibold tabular ${d === day ? "bg-ink text-bg" : d === today ? "text-tint" : "text-ink"}`}>
                {Number(d.slice(8))}
              </span>
              <span className="flex h-[5px] gap-[2px]">
                {(doneByDay.get(d) ?? []).slice(0, 3).map((activity) => (
                  <span key={activity} className="size-[5px] rounded-full" style={{ background: DOT[colorFor(activity)] }} />
                ))}
              </span>
            </Link>
          ))}
        </div>
        <Link href={href(addDays(monday, 7))} aria-label="Semana siguiente" className="px-1 text-soft">
          <ChevronRight className="size-5" />
        </Link>
      </div>

      <section>
        <h2 className="section-label">{formatDay(day, { weekday: "long", day: "numeric" })}</h2>
        <ul className="card">
          {dayEntries.map((entry, i) => (
            <MoveEntry
              key={entry.id}
              id={entry.id}
              activity={entry.activity}
              done={entry.done}
              divider={i > 0}
              detail={[formatAmount(entry.amount, entry.unit), entry.time].filter(Boolean).join(" · ")}
            />
          ))}
          <li>
            <Link href={`/move/add?date=${day}`} className={`row text-tint ${dayEntries.length ? "hairline" : ""}`}>
              <span className="flex size-7 items-center justify-center rounded-[7px] bg-tint-soft">
                <Plus className="size-[17px]" />
              </span>
              Apuntar o planificar
            </Link>
          </li>
        </ul>
      </section>

      {activities.length > 0 && (
        <section>
          <h2 className="section-label">Tus actividades</h2>
          <div className="flex flex-wrap gap-1.5 px-1">
            {activities.map((activity) => (
              <Link key={activity} href={`/move/add?date=${day}&activity=${encodeURIComponent(activity)}`}>
                <Tag color={colorFor(activity)} className="capitalize">
                  {activity}
                </Tag>
              </Link>
            ))}
            <Link href={`/move/add?date=${day}`}>
              <Tag color="gray">+ Nueva</Tag>
            </Link>
          </div>
        </section>
      )}
    </Screen>
  );
}
