import { DragSheet } from "@/components/ui/drag-sheet";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AddFoodForm } from "@/features/food/components/add-food-form";
import { MEAL_SLOTS } from "@/features/food/kcal";
import { getMeal, listFoods } from "@/features/food/queries";
import { isDayKey } from "@/lib/dates";
import { photosEnabled } from "@/lib/storage";
import { requireHouseholdId, userToday } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Añadir comida" };

export default async function AddFoodPage({ searchParams }: PageProps<"/food/add">) {
  const userId = await requireUserId();
  const [today, householdId] = await Promise.all([userToday(userId), requireHouseholdId(userId)]);
  const { date, plan, slot, edit } = await searchParams;
  const settings = await getUserSettings(userId);
  // Simple mode hides everything about kcal; the mode only changes in Settings
  const showKcal = settings.mealMode === "kcal";
  if (date !== undefined && (typeof date !== "string" || !isDayKey(date))) notFound();
  const foods = await listFoods(householdId);
  // ?edit=<mealId>: the same sheet, filled in with that meal (only if it's in your household)
  const meal = typeof edit === "string" ? await getMeal(householdId, userId, edit) : null;
  if (edit !== undefined && !meal) notFound();

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/35 pt-[max(3rem,calc(env(safe-area-inset-top)+0.75rem))] lg:items-center lg:justify-center lg:p-8">
      <DragSheet closeHref={(date ?? today) === today ? "/food" : `/food?date=${date}`} className="mx-auto flex w-full max-w-md flex-1 animate-[sheet-up_0.3s_ease-out] flex-col overflow-hidden rounded-t-[12px] bg-bg px-4 lg:max-h-[85vh] lg:max-w-lg lg:rounded-[10px] lg:px-6 lg:shadow-2xl">
      <AddFoodForm
        foods={foods}
        date={meal?.date ?? date ?? today}
        today={today}
        showKcal={showKcal}
        photosEnabled={photosEnabled}
        editing={
          meal
            ? {
                id: meal.id,
                name: meal.name,
                slot: meal.slot,
                grams: meal.grams,
                kcal: meal.kcal,
                ingredients: meal.ingredients.map((i) => [i.name, i.quantity].filter(Boolean).join(" ")).join("\n"),
                eaten: meal.eaten,
                hasPhoto: meal.hasPhoto,
              }
            : undefined
        }
        initialSlot={MEAL_SLOTS.find((s) => s === slot)}
        startPlanned={plan === "1" || (date ?? today) > today}
      />
      </DragSheet>
    </div>
  );
}
