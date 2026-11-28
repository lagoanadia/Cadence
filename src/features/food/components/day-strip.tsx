import Link from "next/link";
import { addDays, type DayKey, formatDay } from "@/lib/dates";

type Props = {
  selected: DayKey;
  today: DayKey;
  hrefFor: (day: DayKey) => string;
  marked?: Set<string>;
};

/** Five days around the selected one, like the calendar widget. Each day is a link. */
export function DayStrip({ selected, today, hrefFor, marked }: Props) {
  const days = Array.from({ length: 5 }, (_, i) => addDays(selected, i - 2));
  return (
    <nav aria-label="Pick a day" className="flex justify-between px-1">
      {days.map((day) => {
        const active = day === selected;
        return (
          <Link
            key={day}
            href={hrefFor(day)}
            aria-current={active ? "date" : undefined}
            className="flex w-12 flex-col items-center gap-1.5"
          >
            <span className={`text-[13px] ${day === today ? "font-semibold text-ink" : "text-ink-soft"}`}>
              {day === today ? "Today" : formatDay(day, { weekday: "short" })}
            </span>
            <span
              className={`flex size-11 items-center justify-center rounded-full text-[18px] font-semibold tabular ${active ? "accent-glow" : ""}`}
            >
              {formatDay(day, { day: "numeric" })}
            </span>
            <span className={`size-1.5 rounded-full ${marked?.has(day) && !active ? "bg-accent" : "bg-transparent"}`} />
          </Link>
        );
      })}
    </nav>
  );
}
