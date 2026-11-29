"use client";

import { Check, Plus } from "lucide-react";
import { useOptimistic, useRef, useTransition } from "react";
import { FieldErrors } from "@/components/ui/field";
import { Paper } from "@/components/ui/paper";
import { CATEGORIES, type Category } from "@/features/shopping/category";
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
      <form ref={form} onSubmit={onSubmit} className="mt-5 flex items-center gap-3 border-2 border-dashed border-ink-faint bg-white/40 px-4">
        <Plus className="size-5 shrink-0" />
        <input name="name" placeholder="add an item…" aria-label="Item" autoComplete="off" className="h-[52px] min-w-0 flex-1 bg-transparent font-mono text-[15px] outline-none" />
        <input name="quantity" placeholder="qty" aria-label="Quantity" className="h-[52px] w-14 bg-transparent text-right font-mono text-[14px] outline-none" />
        <button type="submit" disabled={pending} className="sr-only">
          Add
        </button>
      </form>
      <FieldErrors errors={errors.name} />

      <div className="mt-4 flex flex-col gap-4">
        {groups.map((group) => (
          <Paper key={group.category} corner={group.category} className="px-5 pt-4 pb-2">
            <p className="label-mono">{group.category}</p>
            <ul className="mt-1">
              {group.items.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => toggle(item)} aria-pressed={item.done} className="flex w-full items-center gap-3 py-2.5 text-left">
                    <span className={`flex size-6 shrink-0 items-center justify-center border-2 ${item.done ? "border-ink bg-ink text-on-ink" : "border-ink/70"}`}>
                      {item.done && <Check className="size-4" strokeWidth={3} />}
                    </span>
                    <span className={`flex-1 text-[16px] ${item.done ? "text-ink-soft line-through" : ""}`}>{item.name}</span>
                    {item.quantity && <span className="font-mono text-[13px] text-ink-soft">{item.quantity}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </Paper>
        ))}
        {groups.length === 0 && <p className="hand mt-6 text-center text-[24px]">the list is empty. nice!</p>}
      </div>

      {bought > 0 && (
        <button type="button" onClick={() => startTransition(() => clearBoughtAction())} className="hand mt-4 self-start text-[22px]">
          + clear the {bought} bought
        </button>
      )}
    </>
  );
}
