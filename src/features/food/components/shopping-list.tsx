"use client";

import { Plus } from "lucide-react";
import { useOptimistic, useRef, useTransition } from "react";
import { FieldErrors } from "@/components/ui/field";
import { useActionForm } from "@/lib/use-action-form";
import { addShoppingAction, clearBoughtAction, toggleShoppingAction } from "../actions";

type Item = { id: string; name: string; quantity: string | null; done: boolean };

type Props = {
  items: Item[];
};

/** The shared list: whoever is at the shop ticks things off, both phones update. */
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

  const bought = optimistic.filter((item) => item.done).length;

  return (
    <>
      <ul className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto">
        {optimistic.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => toggle(item)}
              aria-pressed={item.done}
              className={`flex w-full items-center gap-3.5 border-b border-white/10 py-3.5 text-left transition ${item.done ? "opacity-40" : ""}`}
            >
              <span className={`size-6 shrink-0 rounded-[9px] ${item.done ? "accent-glow" : "border-2 border-white/35"}`} />
              <span className={`flex-1 text-[17px] font-medium ${item.done ? "line-through" : ""}`}>{item.name}</span>
              {item.quantity && <span className="text-[15px] text-ink-soft">{item.quantity}</span>}
            </button>
          </li>
        ))}
        {optimistic.length === 0 && <li className="m-auto text-[15px] text-ink-soft">The list is empty.</li>}
      </ul>

      {bought > 0 && (
        <button type="button" onClick={() => startTransition(() => clearBoughtAction())} className="mt-3 self-center text-[14px] text-ink-soft underline underline-offset-4">
          Clear {bought} bought
        </button>
      )}

      <form ref={form} onSubmit={onSubmit} className="mt-4 flex gap-2">
        <input name="name" placeholder="Add item" aria-label="Item" autoComplete="off" className="h-[52px] min-w-0 flex-1 rounded-full border border-white/25 bg-white/5 px-5 outline-none focus:border-white/40" />
        <input name="quantity" placeholder="Qty" aria-label="Quantity" className="h-[52px] w-20 rounded-full border border-white/25 bg-white/5 px-3 text-center outline-none focus:border-white/40" />
        <button type="submit" disabled={pending} aria-label="Add" className="flex size-[52px] shrink-0 items-center justify-center rounded-full bg-white text-[#1d2b1b] disabled:opacity-50">
          <Plus className="size-6" />
        </button>
      </form>
      <FieldErrors errors={errors.name} />
    </>
  );
}
