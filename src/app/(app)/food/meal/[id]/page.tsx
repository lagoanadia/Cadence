import { Clock, Flame, Tag as TagIcon, User } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Tag } from "@/components/ui/ios";
import { SheetScreen } from "@/components/ui/screen";
import { MealDetail } from "@/features/food/components/meal-detail";
import { MealIcon, SLOT_COLOR } from "@/features/food/components/meal-icon";
import { SLOT_LABELS } from "@/features/food/kcal";
import { getMeal, listShopping } from "@/features/food/queries";
import { requireHouseholdId } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Comida" };

type PropProps = { Icon: typeof Clock; label: string; children: React.ReactNode };

/** A Notion-style property line: grey label on the left, value on the right. */
function Property({ Icon, label, children }: PropProps) {
  return (
    <div className="flex min-h-9 items-center text-[15px]">
      <span className="flex w-[120px] items-center gap-1.5 text-soft">
        <Icon className="size-[15px]" /> {label}
      </span>
      {children}
    </div>
  );
}

export default async function MealPage({ params }: PageProps<"/food/meal/[id]">) {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  const { id } = await params;
  const meal = await getMeal(householdId, userId, id);
  if (!meal) notFound(); // also when the id belongs to someone else
  const [shopping, settings] = await Promise.all([listShopping(householdId), getUserSettings(userId)]);

  return (
    <SheetScreen closeHref="/food" nav={{ left: <Link href="/food">Cerrar</Link>, right: <Link href={`/food/add?edit=${meal.id}`} className="font-semibold text-tint">Editar</Link> }}>
      <div>
        <MealIcon slot={meal.slot} size="lg" />
        <h1 className="mt-3 text-[26px] font-bold tracking-tight">{meal.name}</h1>
      </div>
      {meal.hasPhoto && (
        // eslint-disable-next-line @next/next/no-img-element -- private photo, served after a household check
        <img src={`/api/meal-photo/${meal.id}`} alt={`Foto de ${meal.name}`} className="max-h-56 w-full rounded-[8px] object-cover" />
      )}
      <div>
        <Property Icon={TagIcon} label="Comida">
          <Tag color={SLOT_COLOR[meal.slot]}>{SLOT_LABELS[meal.slot]}</Tag>
        </Property>
        {meal.time && (
          <Property Icon={Clock} label="Hora">
            {meal.time}
          </Property>
        )}
        {meal.byPartner && (
          <Property Icon={User} label="Planificada por">
            {meal.byPartner}
          </Property>
        )}
        {settings.mealMode === "kcal" && meal.kcalShared && (
          <Property Icon={Flame} label="Kcal">
            {meal.kcal}
            {meal.grams ? <span className="text-soft"> · {meal.grams} g</span> : null}
          </Property>
        )}
      </div>
      <MealDetail
        mealId={meal.id}
        ingredients={meal.ingredients}
        onList={shopping.filter((item) => !item.done).map((item) => item.name.toLowerCase())}
        eaten={meal.eaten}
        backHref="/food"
      />
    </SheetScreen>
  );
}
