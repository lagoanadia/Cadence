import { Plus, ShoppingCart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DOT, SegmentedLinks, Tag } from "@/components/ui/ios";
import { Screen } from "@/components/ui/screen";
import { SLOT_COLOR } from "@/features/food/components/meal-icon";
import { MealRow } from "@/features/food/components/meal-row";
import { dayTotals, formatKcal, MEAL_SLOTS } from "@/features/food/kcal";
import { listMeals, listShopping, weekSlots } from "@/features/food/queries";
import { addDays, formatDay, isDayKey, startOfWeek } from "@/lib/dates";
import { requireHouseholdId, userToday } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Meals" };

export default async function FoodPage({ searchParams }: PageProps<"/food">) {
  const userId = await requireUserId();
  const [today, settings, householdId] = await Promise.all([userToday(userId), getUserSettings(userId), requireHouseholdId(userId)]);
  const { date, mode } = await searchParams;
  if (date !== undefined && (typeof date !== "string" || !isDayKey(date))) notFound();
  const day = date ?? today;
  // Simple = just tick meals off; Kcal = also count them against your goal.
  // The default comes from Settings; the switch here changes it for this visit.
  const kcalMode = mode === "kcal" || (mode !== "simple" && settings.mealMode === "kcal");

  const monday = startOfWeek(day, 1);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const [meals, slots, shopping] = await Promise.all([listMeals(householdId, userId, day), weekSlots(householdId, userId, monday, week[6]), listShopping(householdId)]);
  const totals = dayTotals(meals, settings.kcalGoal);
  const sorted = [...meals].sort((a, b) => MEAL_SLOTS.indexOf(a.slot) - MEAL_SLOTS.indexOf(b.slot) || (a.time ?? "").localeCompare(b.time ?? ""));
  const toBuy = shopping.filter((item) => !item.done).length;
  const href = (d: string, kcal: boolean) => {
    const query = new URLSearchParams();
    if (d !== today) query.set("date", d);
    if (kcal !== (settings.mealMode === "kcal")) query.set("mode", kcal ? "kcal" : "simple");
    const qs = query.toString();
    return qs ? `/food?${qs}` : "/food";
  };
  const addHref = `/food/add?date=${day}&mode=${kcalMode ? "kcal" : "simple"}`;

  return (
    <Screen
      title="Meals"
      nav={{
        left: (
          <Link href="/food/shopping" aria-label={`Shopping list, ${toBuy} to buy`} className="flex items-center gap-1.5">
            <ShoppingCart className="size-[22px]" />
            {toBuy > 0 && <Tag color="red" className="h-[18px] text-[11px]">{toBuy}</Tag>}
          </Link>
        ),
        right: (
          <Link href={addHref} aria-label="Add a meal">
            <Plus className="size-6" />
          </Link>
        ),
      }}
    >
      <SegmentedLinks
        items={[
          { href: href(day, false), label: "Simple", active: !kcalMode },
          { href: href(day, true), label: "Kcal goal", active: kcalMode },
        ]}
      />

      {/* Week: a dot per meal slot (filled = eaten, ring = planned) */}
      <div className="card flex justify-between px-3 py-2.5">
        {week.map((d) => {
          const daySlots = slots.get(d);
          return (
            <Link key={d} href={href(d, kcalMode)} aria-current={d === day ? "date" : undefined} className="flex w-[38px] flex-col items-center gap-1 text-[12px] text-soft">
              {formatDay(d, { weekday: "narrow" })}
              <span className={`flex size-8 items-center justify-center rounded-full text-[16px] font-semibold tabular ${d === day ? "bg-ink text-bg" : d === today ? "text-tint" : "text-ink"}`}>
                {Number(d.slice(8))}
              </span>
              <span className="flex h-[5px] gap-[2px]">
                {MEAL_SLOTS.map((slot) => {
                  const state = daySlots?.get(slot);
                  const color = DOT[SLOT_COLOR[slot]];
                  return (
                    <span
                      key={slot}
                      className="size-[5px] rounded-full"
                      style={state === true ? { background: color } : state === false ? { boxShadow: `inset 0 0 0 1px ${color}` } : { background: "var(--line)" }}
                    />
                  );
                })}
              </span>
            </Link>
          );
        })}
      </div>

      {kcalMode && (
        <div className="card px-4 py-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[24px] font-bold tracking-tight tabular">
              {formatKcal(totals.eaten)} <span className="text-[15px] font-medium text-soft">/ {formatKcal(settings.kcalGoal)} kcal</span>
            </span>
            <span className="text-[13px] text-soft">{totals.left >= 0 ? `${formatKcal(totals.left)} left` : `${formatKcal(-totals.left)} over`}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-fill">
            <div className="h-full rounded-full bg-tint" style={{ width: `${Math.min(100, (totals.eaten / settings.kcalGoal) * 100)}%` }} />
          </div>
        </div>
      )}

      <ul className="card">
        {sorted.map((meal, i) => (
          <MealRow key={meal.id} meal={meal} showKcal={kcalMode} divider={i > 0} />
        ))}
        <li>
          <Link href={addHref} className={`row text-tint ${sorted.length ? "hairline" : ""}`}>
            <span className="flex size-7 items-center justify-center rounded-[7px] bg-tint-soft">
              <Plus className="size-[17px]" />
            </span>
            Add a meal
          </Link>
        </li>
      </ul>
      <p className="text-center text-[12px] text-soft">
        {meals.filter((m) => m.eaten).length} of {meals.length} logged {day === today ? "today" : formatDay(day, { weekday: "long" })}
      </p>
    </Screen>
  );
}
