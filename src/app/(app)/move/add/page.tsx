import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Screen } from "@/components/ui/screen";
import { MoveForm } from "@/features/move/move-form";
import { recentActivities } from "@/features/move/queries";
import { isDayKey } from "@/lib/dates";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Track movement" };

export default async function AddMovePage({ searchParams }: PageProps<"/move/add">) {
  const userId = await requireUserId();
  const today = await userToday(userId);
  const { date, plan, activity } = await searchParams;
  if (date !== undefined && (typeof date !== "string" || !isDayKey(date))) notFound();
  const day = date ?? today;
  const activities = await recentActivities(userId);

  return (
    <Screen>
      <MoveForm
        activities={activities}
        date={day}
        planned={plan === "1" || day > today}
        initialActivity={typeof activity === "string" ? activity.slice(0, 40) : ""}
        backHref={day === today ? "/move" : `/move?date=${day}`}
      />
    </Screen>
  );
}
