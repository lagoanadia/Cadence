"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldErrors } from "@/components/ui/field";
import { logMoveAction } from "@/features/tracking/actions";
import { useActionForm } from "@/lib/use-action-form";
import { MOVE_UNITS } from "./stats";

type Props = {
  activities: string[];
  date: string;
};

const DEFAULTS = ["walk", "weights", "dance", "yoga", "bike"];

/**
 * Anything counts. Pick (or type) what you did; a number is optional, and you
 * choose what it measures: minutes, steps, sets…
 */
export function MoveForm({ activities, date }: Props) {
  const choices = [...new Set([...activities, ...DEFAULTS])].slice(0, 3);
  const [activity, setActivity] = useState(choices[0] ?? "walk");
  const [unit, setUnit] = useState<string>("min");
  const form = useRef<HTMLFormElement>(null);
  const { pending, onSubmit, errors } = useActionForm(logMoveAction, () => form.current?.reset());

  function nextUnit() {
    setUnit((current) => MOVE_UNITS[(MOVE_UNITS.indexOf(current as (typeof MOVE_UNITS)[number]) + 1) % MOVE_UNITS.length]);
  }

  return (
    <form ref={form} onSubmit={onSubmit} className="flex flex-col gap-3">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="unit" value={unit} />
      <div className="flex justify-center gap-5 text-[16px]">
        {choices.map((choice) => (
          <button
            key={choice}
            type="button"
            aria-pressed={activity === choice}
            onClick={() => setActivity(choice)}
            className={`capitalize ${activity === choice ? "font-semibold text-ink" : "text-ink-soft"}`}
          >
            {choice}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          name="activity"
          value={activity}
          onChange={(event) => setActivity(event.target.value)}
          aria-label="Activity"
          placeholder="Anything counts"
          className="h-[52px] min-w-0 flex-1 rounded-full border border-white/25 bg-white/5 px-5 outline-none focus:border-white/60"
        />
        <div className="flex h-[52px] w-[130px] items-center rounded-full border border-white/25 bg-white/5 pr-3">
          <input name="amount" inputMode="numeric" placeholder="—" aria-label="Amount (optional)" className="w-full min-w-0 bg-transparent text-center outline-none" />
          <button type="button" onClick={nextUnit} aria-label={`Unit: ${unit}. Tap to change`} className="shrink-0 text-[15px] font-semibold">
            {unit}
          </button>
        </div>
      </div>
      <FieldErrors errors={errors.activity ?? errors.amount} />
      <Button type="submit" disabled={pending}>
        {pending ? "Counting…" : "Count it"}
      </Button>
    </form>
  );
}
