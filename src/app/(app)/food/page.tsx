import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Tag } from "@/components/ui/ios";
import { Screen } from "@/components/ui/screen";
import { SLOT_COLOR } from "@/features/food/components/meal-icon";
import { MealRow } from "@/features/food/components/meal-row";
import { CopyWeekButton } from "@/features/food/components/copy-week-button";
import { MealsTabs } from "@/features/food/components/meals-tabs";
import { PLANNER_SLOTS, weekName } from "@/features/food/planner";
import {
  dayTotals,
  formatKcal,
  MEAL_SLOTS,
  SLOT_LABELS,
} from "@/features/food/kcal";
import {
  listMeals,
  listMealsBetween,
  listShopping,
} from "@/features/food/queries";
import { addDays, formatDay, isDayKey, startOfWeek } from "@/lib/dates";
import { requireHouseholdId, userToday } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Comidas" };

export default async function FoodPage({ searchParams }: PageProps<"/food">) {
  const userId = await requireUserId();
  const [today, settings, householdId] = await Promise.all([
    userToday(userId),
    getUserSettings(userId),
    requireHouseholdId(userId),
  ]);
  const { date } = await searchParams;
  if (date !== undefined && (typeof date !== "string" || !isDayKey(date)))
    notFound();
  const day = date ?? today;
  // Simple = just tick meals off, nothing about kcal anywhere; Kcal = also count
  // them against your goal. Chosen in Settings.
  const kcalMode = settings.mealMode === "kcal";

  const monday = startOfWeek(day, 1);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const thisMonday = startOfWeek(today, 1);
  const [meals, weekMeals, shopping] = await Promise.all([
    listMeals(householdId, userId, day),
    listMealsBetween(householdId, userId, monday, week[6]),
    listShopping(householdId),
  ]);
  const totals = dayTotals(
    meals.filter((m) => m.kcalShared),
    settings.kcalGoal,
  );
  const sorted = [...meals].sort(
    (a, b) =>
      MEAL_SLOTS.indexOf(a.slot) - MEAL_SLOTS.indexOf(b.slot) ||
      (a.time ?? "").localeCompare(b.time ?? ""),
  );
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
                  { monday: addDays(thisMonday, 7), label: "La semana que viene" },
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
      <table className="w-full table-fixed border-collapse text-[12px]">
        <thead>
          <tr className="text-left text-soft">
            <th className="w-10 border border-line px-1 py-1 font-normal" />
            {PLANNER_SLOTS.map((slot) => (
              <th
                key={slot}
                className="border border-line px-1.5 py-1 font-normal"
              >
                {SLOT_LABELS[slot]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {week.map((d) => (
            <tr key={d} className={d === day ? "bg-tint-soft/40" : ""}>
              <td className="border border-line px-1 py-1">
                <Link
                  href={href(d)}
                  aria-current={d === day ? "date" : undefined}
                  className={
                    d === day || d === today ? "font-semibold" : "text-soft"
                  }
                >
                  {formatDay(d, { weekday: "short" })}
                </Link>
              </td>
              {PLANNER_SLOTS.map((slot) => {
                const cell = weekMeals.filter(
                  (m) => m.date === d && m.slot === slot,
                );
                return (
                  <td
                    key={slot}
                    className="border border-line px-1 py-1 align-top"
                  >
                    {cell.length ? (
                      <span className="flex flex-col items-start gap-0.5">
                        {cell.map((m) => (
                          <Link
                            key={m.id}
                            href={`/food/meal/${m.id}`}
                            className="max-w-full"
                          >
                            <Tag
                              color={SLOT_COLOR[slot]}
                              className={`max-w-full truncate text-[11px] ${m.eaten ? "" : "opacity-70"}`}
                            >
                              {m.name}
                            </Tag>
                          </Link>
                        ))}
                      </span>
                    ) : (
                      <Link
                        href={`/food/add?date=${d}&slot=${slot}${d > today ? "&plan=1" : ""}`}
                        aria-label={`Añadir ${SLOT_LABELS[slot].toLowerCase()} el ${formatDay(d, { weekday: "long" })}`}
                        className="block text-faint"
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

      <h2 className="section-label -mb-3">
        {day === today
          ? "Hoy"
          : formatDay(day, { weekday: "long", day: "numeric" })}
      </h2>
      {kcalMode && (
        <div className="card px-4 py-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[24px] font-bold tracking-tight tabular">
              {formatKcal(totals.eaten)}{" "}
              <span className="text-[15px] font-medium text-soft">
                / {formatKcal(settings.kcalGoal)} kcal
              </span>
            </span>
            <span className="text-[13px] text-soft">
              {totals.left >= 0
                ? `quedan ${formatKcal(totals.left)}`
                : `${formatKcal(-totals.left)} de más`}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-fill">
            <div
              className="h-full rounded-full bg-tint"
              style={{
                width: `${Math.min(100, (totals.eaten / settings.kcalGoal) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      <ul className="card">
        {sorted.map((meal, i) => (
          <MealRow
            key={meal.id}
            meal={meal}
            showKcal={kcalMode}
            divider={i > 0}
          />
        ))}
        <li>
          <Link
            href={addHref}
            className={`row text-tint ${sorted.length ? "hairline" : ""}`}
          >
            <span className="flex size-7 items-center justify-center rounded-[7px] bg-tint-soft">
              <Plus className="size-[17px]" />
            </span>
            {day > today ? "Planificar comida" : "Añadir comida"}
          </Link>
        </li>
      </ul>
      <p className="text-center text-[12px] text-soft">
        {meals.filter((m) => m.eaten).length} de {meals.length} apuntadas{" "}
        {day === today ? "hoy" : formatDay(day, { weekday: "long" })}
      </p>
    </Screen>
  );
}
