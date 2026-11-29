"use client";

import { Check, ShoppingCart, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { CheckBox } from "@/components/ui/ios";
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

/** Ingredients (ticked = on the shopping list; tap to add one), eaten, add all, delete. */
export function MealDetail({ mealId, ingredients, onList, eaten, backHref }: Props) {
  const router = useRouter();
  const [listed, addListed] = useOptimistic(new Set(onList), (current, names: string[]) => new Set([...current, ...names]));
  const [isEaten, setEaten] = useOptimistic(eaten);
  const [pending, startTransition] = useTransition();
  const missing = ingredients.filter((i) => !listed.has(i.name.toLowerCase()));

  function add(names: string[], only?: string) {
    startTransition(async () => {
      addListed(names.map((n) => n.toLowerCase()));
      await addIngredientsAction(mealId, only);
    });
  }

  return (
    <>
      {ingredients.length > 0 && (
        <section>
          <h2 className="section-label">Ingredientes</h2>
          <div className="card">
            {ingredients.map((ingredient, i) => {
              const isListed = listed.has(ingredient.name.toLowerCase());
              return (
                <button
                  key={ingredient.name}
                  type="button"
                  disabled={isListed}
                  onClick={() => add([ingredient.name], ingredient.name)}
                  aria-label={isListed ? `${ingredient.name} está en la lista` : `Añadir ${ingredient.name} a la lista de la compra`}
                  className={`row w-full text-left ${i > 0 ? "hairline-full" : ""}`}
                >
                  <span className="flex-1">{ingredient.name}</span>
                  {ingredient.quantity && <span className="text-[15px] text-soft">{ingredient.quantity}</span>}
                  <CheckBox checked={isListed} />
                </button>
              );
            })}
          </div>
          <p className="px-4 pt-1.5 text-[13px] text-soft">Marcado = ya está en la lista de la compra. Toca uno para añadirlo.</p>
        </section>
      )}

      <div className="mt-auto flex gap-2.5 pt-4">
        <Button
          type="button"
          variant="gray"
          className="flex-1"
          disabled={pending}
          aria-pressed={isEaten}
          onClick={() =>
            startTransition(async () => {
              setEaten(!isEaten);
              await toggleEatenAction(mealId, !isEaten);
            })
          }
        >
          <Check className="size-5" /> {isEaten ? "Comida" : "Me la he comido"}
        </Button>
        {missing.length > 0 ? (
          <Button type="button" className="flex-[1.4]" disabled={pending} onClick={() => add(missing.map((i) => i.name))}>
            <ShoppingCart className="size-5" /> Add {missing.length} a la lista
          </Button>
        ) : (
          <Button
            type="button"
            variant="gray"
            className="flex-1 text-danger"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await deleteMealAction(mealId);
                router.push(backHref);
              })
            }
          >
            <Trash2 className="size-5" /> Borrar
          </Button>
        )}
      </div>
    </>
  );
}
