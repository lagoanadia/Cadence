import { DragSheet } from "@/components/ui/drag-sheet";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MoveForm } from "@/features/move/move-form";
import { recentActivities } from "@/features/move/queries";
import { isDayKey } from "@/lib/dates";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Apuntar movimiento" };

export default async function AddMovePage({ searchParams }: PageProps<"/move/add">) {
  const userId = await requireUserId();
  const today = await userToday(userId);
  const { date, plan, activity } = await searchParams;
  if (date !== undefined && (typeof date !== "string" || !isDayKey(date))) notFound();
  const day = date ?? today;
  const activities = await recentActivities(userId);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/35 pt-[max(3rem,calc(env(safe-area-inset-top)+0.75rem))] lg:items-center lg:justify-center lg:p-8">
      <DragSheet closeHref={day === today ? "/move" : `/move?date=${day}`} className="mx-auto flex w-full max-w-md flex-1 animate-[sheet-up_0.3s_ease-out] flex-col overflow-hidden rounded-t-[12px] bg-bg px-4 lg:max-h-[85vh] lg:max-w-lg lg:rounded-[10px] lg:px-6 lg:shadow-2xl">
      <MoveForm
        activities={activities}
        date={day}
        planned={plan === "1" || day > today}
        initialActivity={typeof activity === "string" ? activity.slice(0, 40) : ""}
        backHref={day === today ? "/move" : `/move?date=${day}`}
      />
      </DragSheet>
    </div>
  );
}
