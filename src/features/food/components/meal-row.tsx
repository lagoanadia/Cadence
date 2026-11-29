"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { CheckBox, Tag } from "@/components/ui/ios";
import { toggleEatenAction } from "../actions";
import { SLOT_LABELS } from "../kcal";
import type { MealView } from "../queries";
import { MealIcon, SLOT_COLOR } from "./meal-icon";

type Props = {
  meal: MealView;
  showKcal: boolean;
  divider: boolean;
  /** In the planner: which day it's for ("Tomorrow", "Wed 2"). Formatted on the server. */
  dayLabel?: string;
};

/**
 * One meal in the list. The checkbox marks it eaten; a planned meal (e.g. the
 * dinner your partner is cooking) shows a "Planned" tag until you tick it.
 * Tapping the text opens the meal.
 */
export function MealRow({ meal, showKcal, divider, dayLabel }: Props) {
  const [eaten, setEaten] = useOptimistic(meal.eaten);
  const [, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      setEaten(!eaten);
      await toggleEatenAction(meal.id, !eaten);
    });
  }

  return (
    <li className={`row py-2 ${divider ? "hairline" : ""}`}>
      <MealIcon slot={meal.slot} />
      <Link href={`/food/meal/${meal.id}`} className="min-w-0 flex-1">
        <span className="block truncate">{meal.name}</span>
        <span className="block truncate text-[13px] text-soft">
          {[dayLabel, SLOT_LABELS[meal.slot], meal.time, meal.byPartner && `de ${meal.byPartner}`, showKcal && meal.kcalShared && `${meal.kcal} kcal`].filter(Boolean).join(" · ")}
        </span>
      </Link>
      {!eaten && <Tag color={SLOT_COLOR[meal.slot]}>Planificada</Tag>}
      <button type="button" onClick={toggle} aria-pressed={eaten} aria-label={eaten ? `Marcar ${meal.name} como no comida` : `Me he comido ${meal.name}`} className="-m-2 p-2">
        <CheckBox checked={eaten} />
      </button>
    </li>
  );
}
