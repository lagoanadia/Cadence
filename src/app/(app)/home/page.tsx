import { Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Stat, Tag } from "@/components/ui/ios";
import { Screen } from "@/components/ui/screen";
import { MicButton } from "@/features/assistant/mic-button";
import { SLOT_COLOR } from "@/features/food/components/meal-icon";
import { dayTotals, formatKcal, MEAL_SLOTS, SLOT_LABELS } from "@/features/food/kcal";
import { listMeals } from "@/features/food/queries";
import { colorFor } from "@/features/move/colors";
import { listMoves } from "@/features/move/queries";
import { formatAmount, todayHeadline } from "@/features/move/stats";
import { getProgress } from "@/features/progress/queries";
import { type TodayItem, TodayList } from "@/features/today/today-list";
import { listWeights } from "@/features/weight/queries";
import { changeSinceStart, formatKg } from "@/features/weight/weight";
import { formatDay } from "@/lib/dates";
import { requireHouseholdId, userToday } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Today" };

// Today = one screen: who you are, three numbers, and one checklist of the day.
export default async function TodayPage() {
  const userId = await requireUserId();
  const [today, householdId, settings] = await Promise.all([userToday(userId), requireHouseholdId(userId), getUserSettings(userId)]);
  const [progress, meals, moves, weights] = await Promise.all([
    getProgress(userId, today),
    listMeals(householdId, userId, today),
    listMoves(userId, today, today),
    listWeights(userId),
  ]);

  const latest = weights.at(-1) ?? null;
  const weighedToday = latest?.date === today;
  const moved = todayHeadline(moves.filter((m) => m.done));
  const items: TodayItem[] = [
    ...[...meals]
      .sort((a, b) => MEAL_SLOTS.indexOf(a.slot) - MEAL_SLOTS.indexOf(b.slot))
      .map((meal) => ({
        key: `meal-${meal.id}`,
        kind: "meal" as const,
        id: meal.id,
        label: meal.name,
        note: meal.byPartner,
        tag: SLOT_LABELS[meal.slot],
        color: SLOT_COLOR[meal.slot],
        done: meal.eaten,
      })),
    ...moves.map((move) => ({
      key: `move-${move.id}`,
      kind: "move" as const,
      id: move.id,
      label: [move.activity[0].toUpperCase() + move.activity.slice(1), formatAmount(move.amount, move.unit) || move.time].filter(Boolean).join(" · "),
      note: null,
      tag: "Move",
      color: colorFor(move.activity),
      done: move.done,
    })),
    { key: "weight", kind: "weight", id: "weight", label: weighedToday && latest ? `Weighed in · ${formatKg(latest.kgTenths)} kg` : "Weigh in", note: null, tag: "Weight", color: "gray", done: weighedToday },
  ];

  return (
    <Screen
      title="Today"
      subtitle={formatDay(today, { weekday: "long", day: "numeric", month: "long" })}
      nav={{
        right: (
          <Link href="/settings" aria-label="Settings">
            <Settings className="size-[22px]" />
          </Link>
        ),
      }}
      className="pb-24"
    >
      <Link href="/avatar" className="card row min-h-16 gap-3 py-2.5">
        <span className="size-11 shrink-0 overflow-hidden rounded-full bg-[#e9e5dc]">
          <Avatar config={progress.avatar} label="Your avatar" className="size-full" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{progress.streak > 0 ? `${progress.streak}-day streak` : "A fresh start"}</span>
          <span className="block truncate text-[13px] text-soft">{progress.message}</span>
        </span>
        <Tag color="green">Level {progress.level}</Tag>
      </Link>

      <div className="card flex">
        {settings.mealMode === "kcal" ? (
          <Stat value={formatKcal(Math.max(0, dayTotals(meals.filter((m) => m.kcalShared), settings.kcalGoal).left))} label="kcal left" />
        ) : (
          <Stat value={`${meals.filter((m) => m.eaten).length}/${meals.length}`} label="meals" />
        )}
        <Stat value={latest ? formatKg(latest.kgTenths) : "—"} label={weights.length > 1 ? `kg · ${(changeSinceStart(weights) / 10).toFixed(1)}` : "kg"} />
        <Stat value={moved.value > 0 && moved.label.startsWith("min") ? `${moved.value}m` : String(moved.value)} label="moved" />
      </div>

      <section>
        <h2 className="section-label">Today&apos;s list</h2>
        <TodayList items={items} />
      </section>

      <div className="pointer-events-none fixed inset-x-0 bottom-[96px] z-30 flex justify-center lg:hidden">
        <div className="pointer-events-auto">
          <MicButton />
        </div>
      </div>
    </Screen>
  );
}
