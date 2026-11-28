"use client";

import { Check, X } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { deleteMealAction, toggleEatenAction } from "../actions";
import { SLOT_LABELS } from "../kcal";
import type { MealView } from "../queries";

type Props = {
  meal: MealView;
};

/**
 * One meal. Planned meals (e.g. dinner your partner is cooking) look faded
 * until you tap "Ate it"; only then do they count against today's kcal.
 */
export function MealRow({ meal }: Props) {
  const [eaten, setEaten] = useOptimistic(meal.eaten);
  const [pending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      setEaten(!eaten);
      await toggleEatenAction(meal.id, !eaten);
    });
  }

  return (
    <li className={`flex items-center gap-3 border-b border-white/15 py-3.5 ${pending ? "opacity-70" : ""} ${eaten ? "" : "opacity-75"}`}>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-ink-soft">
          {SLOT_LABELS[meal.slot]}
          {!eaten && (meal.byPartner ? ` · by ${meal.byPartner}` : " · planned")}
        </p>
        <p className="truncate text-[17px] font-medium">{meal.name}</p>
      </div>
      {!eaten ? (
        <button type="button" onClick={toggle} aria-label={`I ate ${meal.name}`} className="accent-glow flex h-9 items-center gap-1 rounded-full px-3 text-[14px] font-semibold">
          <Check className="size-4" strokeWidth={3} /> Ate it
        </button>
      ) : null}
      <span className="hero-number w-14 text-right text-[24px]">{meal.kcal}</span>
      <button
        type="button"
        onClick={() => startTransition(() => deleteMealAction(meal.id))}
        aria-label={`Delete ${meal.name}`}
        className="-mr-1 flex size-7 shrink-0 items-center justify-center text-ink-faint"
      >
        <X className="size-4" />
      </button>
    </li>
  );
}
