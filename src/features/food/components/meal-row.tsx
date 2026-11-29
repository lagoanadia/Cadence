"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { CheckMark } from "@/components/ui/check";
import { Paper } from "@/components/ui/paper";
import { toggleEatenAction } from "../actions";
import { SLOT_LABELS } from "../kcal";
import type { MealView } from "../queries";
import { MealIcon, SLOT_CORNER } from "./meal-icon";

type Props = {
  meal: MealView;
  showKcal: boolean;
};

/**
 * One meal card. Eaten = green tick. Planned (e.g. dinner your partner is
 * cooking) = a black "log" button; it only counts once you tap it.
 * Tapping the card opens the meal with its ingredients.
 */
export function MealRow({ meal, showKcal }: Props) {
  const [eaten, setEaten] = useOptimistic(meal.eaten);
  const [, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      setEaten(!eaten);
      await toggleEatenAction(meal.id, !eaten);
    });
  }

  return (
    <li>
      <Paper corner={SLOT_CORNER[meal.slot]} className="flex items-center gap-4 py-4 pr-4 pl-5">
        <Link href={`/food/meal/${meal.id}`} className="flex min-w-0 flex-1 items-center gap-4">
          <MealIcon slot={meal.slot} />
          <div className="min-w-0">
            <p className="font-mono text-[11px] tracking-[0.08em] text-ink-soft uppercase">
              {SLOT_LABELS[meal.slot]}
              {meal.time && ` · ${meal.time}`}
              {meal.byPartner && ` · by ${meal.byPartner}`}
            </p>
            <p className="truncate text-[17px] font-medium">{meal.name}</p>
            {showKcal && <p className="font-mono text-[12px] text-ink-soft">{meal.kcal} kcal</p>}
          </div>
        </Link>
        {eaten ? (
          <button type="button" onClick={toggle} aria-label={`Mark ${meal.name} as not eaten`}>
            <CheckMark done />
          </button>
        ) : (
          <button type="button" onClick={toggle} className="rounded-[2px] bg-ink px-4 py-2 text-[15px] font-semibold text-on-ink">
            log
          </button>
        )}
      </Paper>
    </li>
  );
}
