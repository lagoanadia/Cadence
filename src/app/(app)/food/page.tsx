import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Screen } from "@/components/ui/screen";
import { SLOT_COLOR } from "@/features/food/components/meal-icon";
import { CopyWeekButton } from "@/features/food/components/copy-week-button";
import { MealsTabs } from "@/features/food/components/meals-tabs";
import { PLANNER_SLOTS, weekName } from "@/features/food/planner";
import { SLOT_LABELS } from "@/features/food/kcal";
import { listMealsBetween, listShopping } from "@/features/food/queries";
import { addDays, formatDay, isDayKey, startOfWeek } from "@/lib/dates";
import { requireHouseholdId, userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Comidas" };

export default async function FoodPage({ searchParams }: PageProps<"/food">) {
  const userId = await requireUserId();
  const [today, householdId] = await Promise.all([
    userToday(userId),
    requireHouseholdId(userId),
  ]);
  const { date } = await searchParams;
  if (date !== undefined && (typeof date !== "string" || !isDayKey(date)))
    notFound();
  const day = date ?? today;

  const monday = startOfWeek(day, 1);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const thisMonday = startOfWeek(today, 1);
  const [weekMeals, shopping] = await Promise.all([
    listMealsBetween(householdId, userId, monday, week[6]),
    listShopping(householdId),
  ]);
  const toBuy = shopping.filter((item) => !item.done).length;
  const href = (d: string) => (d === today ? "/food" : `/food?date=${d}`);
  const addHref = `/food/add?date=${day}`;

  return (
    <Screen
      title="Comidas"
      nav={{
        right: (
          <>
            {/* Reuse: a current/future week can copy last week; a past week can be reused */}
            {monday >= thisMonday ? (
              <CopyWeekButton
                fromMonday={addDays(monday, -7)}
                targets={[{ monday, label: "Esta semana" }]}
                title="Copiar la semana pasada en esta"
                button="Copiar semana pasada"
              />
            ) : monday < thisMonday && weekMeals.length > 0 ? (
              <CopyWeekButton
                fromMonday={monday}
                targets={[
                  {
                    monday: addDays(thisMonday, 7),
                    label: "La semana que viene",
                  },
                  { monday: thisMonday, label: "Esta semana" },
                ]}
                title={`Comidas ${weekMeals.filter((m) => m.eaten).length} de ${weekMeals.length}`}
                button="Reutilizar esta semana"
              />
            ) : null}
            <Link href={addHref} aria-label="Añadir comida">
              <Plus className="size-6" />
            </Link>
          </>
        ),
      }}
    >
      <MealsTabs active="week" toBuy={toBuy} />

      {/* Week planner: one row per day, one column per meal, like a Notion table */}
      <div className="flex items-center justify-between">
        <Link
          href={href(addDays(monday, -7))}
          aria-label="Semana anterior"
          className="p-1 text-tint"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <p className="text-center">
          <span className="block text-[17px] font-semibold">
            {weekName(monday, thisMonday) ??
              `Semana del ${formatDay(monday, { day: "numeric", month: "short" })}`}
          </span>
          <span className="block text-[12px] text-soft">
            {formatDay(monday, { day: "numeric", month: "short" })} –{" "}
            {formatDay(week[6], { day: "numeric", month: "short" })}
          </span>
        </p>
        <Link
          href={href(addDays(monday, 7))}
          aria-label="Semana siguiente"
          className="p-1 text-tint"
        >
          <ChevronRight className="size-5" />
        </Link>
      </div>
      {/* The week planner: wide (full width), one big cell per meal */}
      <div>
        <table className="w-full table-fixed border-collapse text-[13px]">
          <thead>
            <tr className="text-left text-[12px] text-soft">
              <th className="w-12 border-y border-line" />
              {PLANNER_SLOTS.map((slot) => (
                <th
                  key={slot}
                  className="border border-line px-2 py-1.5 font-medium"
                >
                  {SLOT_LABELS[slot]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {week.map((d) => (
              <tr key={d} className={d === today ? "bg-tint-soft/40" : ""}>
                <td className="border-y border-line py-1.5 text-center">
                  <span className="block text-[11px] text-soft uppercase">
                    {formatDay(d, { weekday: "short" })}
                  </span>
                  <span
                    className={`mx-auto mt-0.5 flex size-7 items-center justify-center rounded-full text-[15px] font-semibold tabular ${d === today ? "bg-tint text-white" : ""}`}
                  >
                    {Number(d.slice(8))}
                  </span>
                </td>
                {PLANNER_SLOTS.map((slot) => {
                  const cell = weekMeals.filter(
                    (m) => m.date === d && m.slot === slot,
                  );
                  return (
                    <td
                      key={slot}
                      className="h-[64px] border border-line p-1 align-top"
                    >
                      {cell.length ? (
                        <span className="flex flex-col gap-1">
                          {cell.map((m) => (
                            <Link
                              key={m.id}
                              href={`/food/meal/${m.id}`}
                              className={`line-clamp-2 rounded-[5px] px-1.5 py-1 text-[12px] leading-tight font-medium ${m.eaten ? "" : "opacity-70"}`}
                              style={{
                                background: `var(--t-${SLOT_COLOR[slot]})`,
                                color: `var(--t-${SLOT_COLOR[slot]}-i)`,
                              }}
                            >
                              {m.name}
                            </Link>
                          ))}
                        </span>
                      ) : (
                        <Link
                          href={`/food/add?date=${d}&slot=${slot}${d > today ? "&plan=1" : ""}`}
                          aria-label={`Añadir ${SLOT_LABELS[slot].toLowerCase()} el ${formatDay(d, { weekday: "long" })}`}
                          className="flex h-full min-h-[52px] items-center justify-center text-[18px] text-faint"
                        >
                          +
                        </Link>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Screen>
  );
}
