"use client";

import { Check, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { CheckMark } from "@/components/ui/check";
import { Paper } from "@/components/ui/paper";
import type { Ingredient } from "@/features/shopping/category";
import { addIngredientsAction, deleteMealAction, toggleEatenAction } from "../actions";

type Props = {
  mealId: string;
  ingredients: Ingredient[];
  /** Ingredient names already on the shopping list (not bought yet), lower case */
  onList: string[];
  eaten: boolean;
  backHref: string;
};

/** Ingredients with "+" to send each to the shopping list, plus eaten / add-all / delete. */
export function MealDetail({ mealId, ingredients, onList, eaten, backHref }: Props) {
  const router = useRouter();
  const [listed, addListed] = useOptimistic(new Set(onList), (current, names: string[]) => new Set([...current, ...names]));
  const [isEaten, setEaten] = useOptimistic(eaten);
  const [pending, startTransition] = useTransition();

  function add(names: string[], only?: string) {
    startTransition(async () => {
      addListed(names.map((n) => n.toLowerCase()));
      await addIngredientsAction(mealId, only);
    });
  }

  return (
    <>
      {ingredients.length > 0 && (
        <Paper corner="lunch" tape="top" className="mt-6 px-5 pt-5 pb-2">
          <div className="flex items-baseline justify-between">
            <h2 className="title text-[22px]">ingredients</h2>
            <span className="font-mono text-[12px] text-ink-soft">tap + to add</span>
          </div>
          <ul className="mt-2">
            {ingredients.map((ingredient) => {
              const isListed = listed.has(ingredient.name.toLowerCase());
              return (
                <li key={ingredient.name} className="flex items-center gap-3 border-b border-dashed border-line py-3 last:border-0">
                  <span className="flex-1 text-[16px]">{ingredient.name}</span>
                  {ingredient.quantity && <span className="font-mono text-[13px] text-ink-soft">{ingredient.quantity}</span>}
                  {isListed ? (
                    <CheckMark done className="size-8" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => add([ingredient.name], ingredient.name)}
                      aria-label={`Add ${ingredient.name} to the shopping list`}
                      className="flex size-8 items-center justify-center border-2 border-ink"
                    >
                      <Plus className="size-4" strokeWidth={2.5} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </Paper>
      )}

      <div className="mt-auto flex gap-2 pt-6">
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setEaten(!isEaten);
              await toggleEatenAction(mealId, !isEaten);
            })
          }
          aria-pressed={isEaten}
        >
          <Check className="size-5" /> {isEaten ? "eaten" : "ate it"}
        </Button>
        {ingredients.length > 0 ? (
          <Button type="button" className="flex-1" disabled={pending} onClick={() => add(ingredients.map((i) => i.name))}>
            <ShoppingCart className="size-5" /> add all to list
          </Button>
        ) : (
          <Button
            type="button"
            variant="white"
            className="flex-1"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await deleteMealAction(mealId);
                router.push(backHref);
              })
            }
          >
            <Trash2 className="size-5" /> delete
          </Button>
        )}
      </div>
    </>
  );
}
