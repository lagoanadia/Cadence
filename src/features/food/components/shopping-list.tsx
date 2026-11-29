"use client";

import { Plus } from "lucide-react";
import { useOptimistic, useRef, useTransition } from "react";
import { FieldErrors } from "@/components/ui/field";
import { CheckBox } from "@/components/ui/ios";
import { CATEGORIES, type Category } from "@/features/shopping/category";

// Category names on screen (the stored values stay in English)
const CATEGORY_LABELS: Record<Category, string> = { fresh: "Fresco", pantry: "Despensa", dairy: "Lácteos", other: "Otros" };
import { useActionForm } from "@/lib/use-action-form";
import { addShoppingAction, clearBoughtAction, toggleShoppingAction } from "../actions";

type Item = { id: string; name: string; quantity: string | null; category: string; done: boolean };

type Props = {
  items: Item[];
};

const isCategory = (value: string): value is Category => (CATEGORIES as readonly string[]).includes(value);

/** The shared list, grouped by aisle. Whoever is at the shop ticks things off. */
export function ShoppingList({ items }: Props) {
  const [optimistic, setOptimistic] = useOptimistic(items, (current, change: { id: string; done: boolean }) =>
    current.map((item) => (item.id === change.id ? { ...item, done: change.done } : item)),
  );
  const [, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const { pending, onSubmit, errors } = useActionForm(addShoppingAction, () => form.current?.reset());

  function toggle(item: Item) {
    startTransition(async () => {
      setOptimistic({ id: item.id, done: !item.done });
      await toggleShoppingAction(item.id, !item.done);
    });
  }

  const groups = CATEGORIES.map((category) => ({
    category,
    items: optimistic.filter((item) => (isCategory(item.category) ? item.category : "other") === category),
  })).filter((group) => group.items.length > 0);
  const bought = optimistic.filter((item) => item.done).length;

  return (
    <>
      <div>
        <form ref={form} onSubmit={onSubmit} className="card row">
          <Plus className="size-[18px] shrink-0 text-tint" />
          <input name="name" placeholder="Añadir" aria-label="Producto" autoComplete="off" className="h-11 min-w-0 flex-1 bg-transparent outline-none" />
          <input name="quantity" placeholder="Cant." aria-label="Cantidad" className="h-11 w-16 bg-transparent text-right text-soft outline-none" />
          <button type="submit" disabled={pending} className="sr-only">
            Añadir
          </button>
        </form>
        <FieldErrors errors={errors.name} />
      </div>

      {groups.map((group) => (
        <section key={CATEGORY_LABELS[group.category]}>
          <h2 className="section-label">{CATEGORY_LABELS[group.category]}</h2>
          <ul className="card">
            {group.items.map((item, i) => (
              <li key={item.id}>
                <button type="button" onClick={() => toggle(item)} aria-pressed={item.done} className={`row w-full text-left ${i > 0 ? "hairline-full" : ""}`}>
                  <CheckBox checked={item.done} />
                  <span className={`flex-1 ${item.done ? "text-soft line-through" : ""}`}>{item.name}</span>
                  {item.quantity && <span className="text-[15px] text-soft">{item.quantity}</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {groups.length === 0 && <p className="pt-6 text-center text-soft">La lista está vacía.</p>}

      {bought > 0 && (
        <button type="button" onClick={() => startTransition(() => clearBoughtAction())} className="text-[15px] text-tint">
          Quitar {bought} comprados
        </button>
      )}
    </>
  );
}
