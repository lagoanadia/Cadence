import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Screen } from "@/components/ui/screen";
import { AddFoodForm } from "@/features/food/components/add-food-form";
import { listFoods, listMembers } from "@/features/food/queries";
import { isDayKey } from "@/lib/dates";
import { requireHouseholdId, userToday } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Add food" };

export default async function AddFoodPage({ searchParams }: PageProps<"/food/add">) {
  const userId = await requireUserId();
  const [today, householdId] = await Promise.all([userToday(userId), requireHouseholdId(userId)]);
  const { date, mode } = await searchParams;
  const settings = await getUserSettings(userId);
  const showKcal = mode === "kcal" || (mode !== "simple" && settings.mealMode === "kcal");
  if (date !== undefined && (typeof date !== "string" || !isDayKey(date))) notFound();
  const [foods, members] = await Promise.all([listFoods(householdId), listMembers(householdId)]);

  return (
    <Screen>
      <AddFoodForm
        foods={foods}
        members={members.map((m) => ({ ...m, isMe: m.id === userId }))}
        date={date ?? today}
        today={today}
        showKcal={showKcal}
      />
    </Screen>
  );
}
