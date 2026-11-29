"use client";

import { Copy } from "lucide-react";
import { useState, useTransition } from "react";
import { CheckBox } from "@/components/ui/ios";
import { copyWeekAction } from "../actions";

type Target = { monday: string; label: string };

type Props = {
  fromMonday: string;
  /** Where the meals can go. One target = a single button; two = you choose. */
  targets: Target[];
  title: string;
  button: string;
};

/**
 * Reuse a week of meals: they're copied as plans into another week (only empty
 * slots are filled) and, if you want, their ingredients go on the shopping list.
 */
export function CopyWeekButton({ fromMonday, targets, title, button }: Props) {
  const [target, setTarget] = useState(targets[0].monday);
  const [withShopping, setWithShopping] = useState(true);
  const [result, setResult] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  // A small icon in the nav bar; the options only appear when you tap it
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={button}
        className="flex"
      >
        <Copy className="size-[21px]" />
      </button>
      {open && (
        <div className="absolute top-8 right-0 z-30 flex w-64 flex-col gap-2 rounded-[8px] border border-line bg-bg px-3 py-2.5 text-[14px] text-ink shadow-lg">
          <p className="font-medium">{title}</p>
          {targets.length > 1 && (
            <div className="flex gap-1.5">
              {targets.map((t) => (
                <button
                  key={t.monday}
                  type="button"
                  aria-pressed={target === t.monday}
                  onClick={() => setTarget(t.monday)}
                  className={`rounded-[6px] px-2.5 py-1 text-[13px] ${target === t.monday ? "bg-tint text-white" : "bg-bg text-soft"}`}
                >
                  Into {t.label.toLowerCase()}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setWithShopping(!withShopping)}
            aria-pressed={withShopping}
            className="flex items-center gap-2 text-left text-soft"
          >
            <CheckBox checked={withShopping} /> Add ingredients to the shopping
            list
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const copied = await copyWeekAction(
                  fromMonday,
                  target,
                  withShopping,
                );
                setResult(
                  copied > 0 ? `Copied ${copied} meals` : "Nothing new to copy",
                );
              })
            }
            className="h-9 rounded-[6px] bg-tint font-medium text-white disabled:opacity-50"
          >
            {pending ? "Copying…" : (result ?? button)}
          </button>
        </div>
      )}
    </div>
  );
}
