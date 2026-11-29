import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Star } from "@/components/ui/paper";
import { Screen } from "@/components/ui/screen";
import { MealDetail } from "@/features/food/components/meal-detail";
import { MealIcon, SLOT_COLORS } from "@/features/food/components/meal-icon";
import { SLOT_LABELS } from "@/features/food/kcal";
import { getMeal, listShopping } from "@/features/food/queries";
import { requireHouseholdId } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Meal" };

export default async function MealPage({ params }: PageProps<"/food/meal/[id]">) {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  const { id } = await params;
  const meal = await getMeal(householdId, userId, id);
  if (!meal) notFound(); // also when the id belongs to someone else
  const [shopping, settings] = await Promise.all([listShopping(householdId), getUserSettings(userId)]);
  const showKcal = settings.mealMode === "kcal";

  return (
    <Screen>
      <div className="flex items-center justify-between">
        <Link href="/food" aria-label="Back to meals" className="icon-btn flex size-12 items-center justify-center">
          <ChevronLeft className="size-5" />
        </Link>
        <span
          className="flex items-center gap-2 rounded-full border-2 px-3 py-1 font-mono text-[12px] tracking-[0.08em] uppercase"
          style={{ borderColor: SLOT_COLORS[meal.slot] }}
        >
          <span className="size-2 rounded-full" style={{ background: SLOT_COLORS[meal.slot] }} />
          {SLOT_LABELS[meal.slot]}
          {meal.time && ` · ${meal.time}`}
        </span>
        <span className="size-12" />
      </div>

      <div className="relative mt-6 flex flex-col items-center text-center">
        <Star className="absolute top-0 right-14 size-9 rotate-12" />
        <MealIcon slot={meal.slot} size="lg" />
        <h1 className="title mt-6 text-[30px]">{meal.name}</h1>
        <p className="mt-2 font-mono text-[13px] text-ink-soft">
          {[showKcal ? `${meal.kcal} kcal` : null, meal.grams ? `${meal.grams} g` : null, meal.byPartner ? `planned by ${meal.byPartner}` : null]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      <MealDetail
        mealId={meal.id}
        ingredients={meal.ingredients}
        onList={shopping.filter((item) => !item.done).map((item) => item.name.toLowerCase())}
        eaten={meal.eaten}
        backHref="/food"
      />
    </Screen>
  );
}
