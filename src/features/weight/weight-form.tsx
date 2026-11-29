"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldErrors, FormMessage } from "@/components/ui/field";
import { saveWeightAction } from "@/features/tracking/actions";
import { useActionForm } from "@/lib/use-action-form";
import { formatKg, parseKg } from "./weight";

type Props = {
  /** Last weight in tenths, used as the starting value. */
  last: number | null;
};

/** Today's weight: tap − / + in 0.1 kg steps, or type it. */
export function WeightForm({ last }: Props) {
  const [value, setValue] = useState(last ? formatKg(last) : "");
  const { state, pending, onSubmit, errors } = useActionForm(saveWeightAction, () => {});

  function step(delta: number) {
    const current = parseKg(value) ?? last ?? 1000;
    setValue(formatKg(Math.min(4000, Math.max(200, current + delta))));
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => step(-1)} aria-label="0.1 kg less" className="flex size-[52px] shrink-0 items-center justify-center border-2 border-ink bg-card">
          <Minus className="size-5" />
        </button>
        <input
          name="kg"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          inputMode="decimal"
          placeholder="0.0"
          aria-label="Weight in kg"
          className="h-[52px] min-w-0 flex-1 rounded-[3px] border border-line bg-card text-center text-[22px] font-semibold tabular outline-none focus:border-ink"
        />
        <button type="button" onClick={() => step(1)} aria-label="0.1 kg more" className="flex size-[52px] shrink-0 items-center justify-center border-2 border-ink bg-card">
          <Plus className="size-5" />
        </button>
        <Button type="submit" disabled={pending} className="px-6">
          {pending ? "…" : "save"}
        </Button>
      </div>
      <FieldErrors errors={errors.kg} />
      <FormMessage status={state.status} message={state.status === "error" ? state.message : undefined} />
    </form>
  );
}
