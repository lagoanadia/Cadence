import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Screen } from "@/components/ui/screen";
import { SegmentedLinks } from "@/components/ui/segmented-links";
import { DayStrip } from "@/features/food/components/day-strip";
import { MealRow } from "@/features/food/components/meal-row";
import { dayTotals, formatKcal, MEAL_SLOTS } from "@/features/food/kcal";
import { listMeals, loggedDays } from "@/features/food/queries";
import { addDays, isDayKey } from "@/lib/dates";
import { requireHouseholdId, userToday } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Food" };

export default async function FoodPage({ searchParams }: PageProps<"/food">) {
  const userId = await requireUserId();
  const [today, settings, householdId] = await Promise.all([userToday(userId), getUserSettings(userId), requireHouseholdId(userId)]);
  const { date } = await searchParams;
  if (date !== undefined && (typeof date !== "string" || !isDayKey(date))) notFound();
  const day = date ?? today;

  const [meals, marked] = await Promise.all([
    listMeals(householdId, userId, day),
    loggedDays(householdId, userId, addDays(day, -2), addDays(day, 2)),
  ]);
  const totals = dayTotals(meals, settings.kcalGoal);
  // Breakfast, lunch, dinner, snack order; inside a slot, the order they were added
  const sorted = [...meals].sort((a, b) => MEAL_SLOTS.indexOf(a.slot) - MEAL_SLOTS.indexOf(b.slot));

  return (
    <Screen>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <SegmentedLinks
            items={[
              { href: "/food", label: "Meals", active: true },
              { href: "/food/shopping", label: "Shopping", active: false },
            ]}
          />
        </div>
        <Link href={`/food/add?date=${day}`} aria-label="Add food" className="accent-glow flex size-12 shrink-0 items-center justify-center rounded-full">
          <Plus className="size-6" />
        </Link>
      </div>

      <div className="flex flex-col items-center py-10 text-center">
        <p className="hero-number text-[76px]">{formatKcal(Math.abs(totals.left))}</p>
        <p className="mt-3 text-[15px] font-medium text-ink-soft">{totals.left >= 0 ? "kcal left" : "kcal over, that's okay"}</p>
        <p className="text-[15px] text-ink-soft">
          {formatKcal(totals.eaten)} of {formatKcal(settings.kcalGoal)}
          {totals.planned > 0 && ` · ${formatKcal(totals.planned)} planned`}
        </p>
      </div>

      <DayStrip selected={day} today={today} marked={new Set(marked)} hrefFor={(d) => (d === today ? "/food" : `/food?date=${d}`)} />

      <ul className="no-scrollbar mt-4 flex min-h-0 flex-1 flex-col overflow-y-auto">
        {sorted.map((meal) => (
          <MealRow key={meal.id} meal={meal} />
        ))}
        {sorted.length === 0 && (
          <li className="m-auto text-center text-[15px] text-ink-soft">
            Nothing yet. Tap + or the mic.
          </li>
        )}
      </ul>
    </Screen>
  );
}
