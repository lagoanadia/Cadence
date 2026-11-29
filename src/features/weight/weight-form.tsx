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

/** Today's weight: − / + in 0.1 kg steps, or type it. */
export function WeightForm({ last }: Props) {
  const [value, setValue] = useState(last ? formatKg(last) : "");
  const { state, pending, onSubmit, errors } = useActionForm(saveWeightAction, () => {});

  function step(delta: number) {
    const current = parseKg(value) ?? last ?? 1000;
    setValue(formatKg(Math.min(4000, Math.max(200, current + delta))));
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="flex items-center gap-2">
        <div className="callout row min-w-0 flex-1 px-3">
          <button type="button" onClick={() => step(-1)} aria-label="0,1 kg menos" className="text-tint">
            <Minus className="size-5" />
          </button>
          <input
            name="kg"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            inputMode="decimal"
            placeholder="0.0"
            aria-label="Peso en kg"
            className="h-11 min-w-0 flex-1 bg-transparent text-center text-[18px] font-semibold tabular outline-none"
          />
          <button type="button" onClick={() => step(1)} aria-label="0,1 kg más" className="text-tint">
            <Plus className="size-5" />
          </button>
        </div>
        <Button type="submit" disabled={pending} className="h-11 px-5">
          {pending ? "…" : "Guardar"}
        </Button>
      </div>
      <FieldErrors errors={errors.kg} />
      <FormMessage status={state.status} message={state.status === "error" ? state.message : undefined} />
    </form>
  );
}
