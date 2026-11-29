import { Pencil, Plus, ShoppingCart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Paper } from "@/components/ui/paper";
import { PageHeader, Screen } from "@/components/ui/screen";
import { SegmentedLinks } from "@/components/ui/segmented-links";
import { ShareButton } from "@/components/ui/share-button";
import { MealRow } from "@/features/food/components/meal-row";
import { SLOT_COLORS } from "@/features/food/components/meal-icon";
import { dayTotals, formatKcal, MEAL_SLOTS, SLOT_LABELS } from "@/features/food/kcal";
import { listMeals, listShopping, weekSlots } from "@/features/food/queries";
import { addDays, diffInDays, formatDay, isDayKey, startOfWeek } from "@/lib/dates";
import { requireHouseholdId, userToday } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Meals" };

/** ISO week number (week 1 contains the first Thursday of the year). */
function weekNumber(monday: string): number {
  const thursday = addDays(monday, 3);
  const jan1 = `${thursday.slice(0, 4)}-01-01`;
  return Math.floor(diffInDays(jan1, thursday) / 7) + 1;
}

export default async function FoodPage({ searchParams }: PageProps<"/food">) {
  const userId = await requireUserId();
  const [today, settings, householdId] = await Promise.all([userToday(userId), getUserSettings(userId), requireHouseholdId(userId)]);
  const { date, mode } = await searchParams;
  if (date !== undefined && (typeof date !== "string" || !isDayKey(date))) notFound();
  const day = date ?? today;
  // Two ways to use it: just tick meals off, or also count kcal against your goal.
  // The default comes from settings; the toggle here switches it for this visit.
  const kcalMode = mode === "kcal" || (mode !== "simple" && settings.mealMode === "kcal");

  const monday = startOfWeek(day, 1);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const [meals, slots, shopping] = await Promise.all([
    listMeals(householdId, userId, day),
    weekSlots(householdId, userId, monday, week[6]),
    listShopping(householdId),
  ]);
  const totals = dayTotals(meals, settings.kcalGoal);
  const sorted = [...meals].sort((a, b) => MEAL_SLOTS.indexOf(a.slot) - MEAL_SLOTS.indexOf(b.slot) || (a.time ?? "").localeCompare(b.time ?? ""));
  const toBuy = shopping.filter((item) => !item.done).length;
  const href = (params: { date?: string; kcal: boolean }) => {
    const query = new URLSearchParams();
    if (params.date && params.date !== today) query.set("date", params.date);
    if (params.kcal !== (settings.mealMode === "kcal")) query.set("mode", params.kcal ? "kcal" : "simple");
    const qs = query.toString();
    return qs ? `/food?${qs}` : "/food";
  };
  const shareText = `${formatDay(day, { weekday: "long", day: "numeric", month: "short" })}\n${sorted
    .map((m) => `${SLOT_LABELS[m.slot]}: ${m.name}`)
    .join("\n")}`;

  return (
    <Screen>
      <PageHeader
        eyebrow={`week ${weekNumber(monday)} · ${formatDay(monday, { day: "numeric" })}-${formatDay(week[6], { day: "numeric", month: "short" })}`}
        title="meals."
      >
        <ShareButton title="Meals" text={shareText} />
        <Link href="/food/shopping" aria-label={`Shopping list, ${toBuy} to buy`} className="icon-btn relative flex size-12 items-center justify-center">
          <ShoppingCart className="size-5" strokeWidth={1.8} />
          {toBuy > 0 && (
            <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-terracotta font-mono text-[11px] text-white">
              {toBuy}
            </span>
          )}
        </Link>
      </PageHeader>

      <div className="mt-5">
        <SegmentedLinks
          items={[
            { href: href({ date: day, kcal: false }), label: "simple tracker", active: !kcalMode },
            { href: href({ date: day, kcal: true }), label: "kcal goal", active: kcalMode },
          ]}
        />
      </div>

      {kcalMode && (
        <Paper corner="terracotta" className="mt-4 px-5 py-5">
          <div className="flex items-start justify-between gap-3">
            <p className="tabular">
              <span className="title text-[36px]">{formatKcal(totals.eaten)}</span>
              <span className="font-mono text-[14px] text-ink-soft"> / {formatKcal(settings.kcalGoal)} kcal</span>
            </p>
            <Link href="/settings" className="flex items-center gap-1.5 border-2 border-ink px-3 py-1.5 text-[14px] font-semibold">
              goal <Pencil className="size-3.5" />
            </Link>
          </div>
          <div className="mt-4 h-4 border-2 border-ink">
            <div className="h-full bg-check" style={{ width: `${Math.min(100, (totals.eaten / settings.kcalGoal) * 100)}%` }} />
          </div>
          <p className="mt-3 flex items-baseline gap-3">
            <span className="font-mono text-[13px] text-ink-soft">
              {totals.left >= 0 ? `${formatKcal(totals.left)} kcal left` : `${formatKcal(-totals.left)} over`}
            </span>
            <span className="hand text-[20px]">{totals.left >= 0 ? "nice & steady!" : "that's okay, tomorrow's new"}</span>
          </p>
        </Paper>
      )}

      {/* Week strip: one little square per meal, in the meal's color (outline = only planned) */}
      <Paper tape="top" className="mt-4 px-4 pt-5 pb-4">
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1">
          {MEAL_SLOTS.map((slot) => (
            <span key={slot} className="flex items-center gap-1.5 font-mono text-[11px] text-ink-soft">
              <span className="size-2.5" style={{ background: SLOT_COLORS[slot] }} />
              {SLOT_LABELS[slot].toLowerCase()}
            </span>
          ))}
        </div>
        <div className="mt-3 flex justify-between">
          {week.map((d) => {
            const daySlots = slots.get(d);
            return (
              <Link key={d} href={href({ date: d, kcal: kcalMode })} aria-current={d === day ? "date" : undefined} className="flex w-10 flex-col items-center gap-1.5">
                <span className="font-mono text-[11px] text-ink-soft">{formatDay(d, { weekday: "narrow" })}</span>
                <span className={`flex size-10 items-center justify-center rounded-full text-[17px] font-semibold tabular ${d === day ? "bg-terracotta text-white" : ""}`}>
                  {Number(d.slice(8))}
                </span>
                <span className="flex gap-[3px]">
                  {MEAL_SLOTS.map((slot) => {
                    const state = daySlots?.get(slot);
                    return (
                      <span
                        key={slot}
                        className="size-[7px]"
                        style={
                          state === true
                            ? { background: SLOT_COLORS[slot] }
                            : state === false
                              ? { boxShadow: `inset 0 0 0 1.5px ${SLOT_COLORS[slot]}` }
                              : { background: "var(--line)" }
                        }
                      />
                    );
                  })}
                </span>
              </Link>
            );
          })}
        </div>
      </Paper>

      <div className="mt-6 flex items-baseline justify-between">
        <h2 className="title text-[26px]">{day === today ? "today" : formatDay(day, { weekday: "long" }).toLowerCase()}</h2>
        <span className="font-mono text-[13px] text-ink-soft">
          {meals.filter((m) => m.eaten).length}/{meals.length} logged
        </span>
      </div>

      <ul className="mt-3 flex flex-col gap-3">
        {sorted.map((meal) => (
          <MealRow key={meal.id} meal={meal} showKcal={kcalMode} />
        ))}
      </ul>

      <Link
        href={`/food/add?date=${day}&mode=${kcalMode ? "kcal" : "simple"}`}
        className="mt-3 flex items-center gap-3 border-2 border-dashed border-ink-faint px-4 py-4 font-mono text-[14px] text-ink-soft"
      >
        <Plus className="size-5 text-ink" /> add a meal…
      </Link>
    </Screen>
  );
}
