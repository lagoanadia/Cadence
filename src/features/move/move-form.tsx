"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldErrors, FormMessage, inputClass } from "@/components/ui/field";
import { Paper } from "@/components/ui/paper";
import { logMoveAction } from "@/features/tracking/actions";
import { useActionForm } from "@/lib/use-action-form";
import { colorFor } from "./colors";
import { MOVE_UNITS } from "./stats";

type Props = {
  activities: string[];
  date: string;
  planned: boolean;
  initialActivity: string;
  backHref: string;
};

/**
 * Track (or plan) one movement. Anything counts: type it or pick one of yours;
 * a number is optional and you choose what it measures (min, steps, sets…).
 */
export function MoveForm({ activities, date, planned, initialActivity, backHref }: Props) {
  const router = useRouter();
  const [activity, setActivity] = useState(initialActivity);
  const [unit, setUnit] = useState<string>("min");
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const { state, pending, onSubmit, errors } = useActionForm(logMoveAction, () => router.push(backHref));

  function nextUnit() {
    setUnit((current) => MOVE_UNITS[(MOVE_UNITS.indexOf(current as (typeof MOVE_UNITS)[number]) + 1) % MOVE_UNITS.length]);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="unit" value={unit} />
      <input type="hidden" name="planned" value={planned ? "true" : "false"} />
      <Link href={backHref} aria-label="Back" className="icon-btn flex size-12 items-center justify-center">
        <ChevronLeft className="size-5" />
      </Link>
      <h1 className="title mt-5 text-[40px]">{planned ? "plan movement." : "track movement."}</h1>

      <Paper corner={planned ? "snack" : "lunch"} className="mt-6 flex flex-col gap-4 px-5 pt-6 pb-5">
        {activities.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {activities.map((choice) => (
              <button
                key={choice}
                type="button"
                aria-pressed={activity === choice}
                onClick={() => setActivity(choice)}
                className="flex items-center gap-2 rounded-full border-2 px-3.5 py-1.5 font-mono text-[12px] tracking-[0.08em] uppercase"
                style={{ borderColor: colorFor(choice), background: activity === choice ? colorFor(choice) : "transparent", color: activity === choice ? "#fff" : undefined }}
              >
                {choice}
              </button>
            ))}
          </div>
        )}
        <label>
          <span className="label-mono">what</span>
          <input
            name="activity"
            value={activity}
            onChange={(event) => setActivity(event.target.value)}
            placeholder="walk, yoga, dancing…"
            className={`${inputClass} mt-1`}
          />
        </label>
        <FieldErrors errors={errors.activity} />
        <div className="flex gap-2">
          <label className="flex-1">
            <span className="label-mono">how much · optional</span>
            <div className={`${inputClass} mt-1 flex items-center`}>
              <input name="amount" inputMode="numeric" placeholder="—" aria-label="Amount (optional)" className="w-full min-w-0 bg-transparent outline-none" />
              <button type="button" onClick={nextUnit} aria-label={`Unit: ${unit}. Tap to change`} className="shrink-0 font-mono text-[14px] font-medium">
                {unit} ↻
              </button>
            </div>
          </label>
          <label className="w-[120px]">
            <span className="label-mono">time</span>
            <input type="time" name="time" value={time} onChange={(event) => setTime(event.target.value)} className={`${inputClass} mt-1`} />
          </label>
        </div>
        <FieldErrors errors={errors.amount} />
      </Paper>

      <div className="mt-3">
        <FormMessage status={state.status} message={state.status === "error" ? state.message : undefined} />
      </div>
      <Button type="submit" disabled={pending} className="mt-auto w-full">
        {pending ? "saving…" : planned ? "plan it" : "count it"}
      </Button>
    </form>
  );
}
