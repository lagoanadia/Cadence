"use client";

import { Clock, Hash, Heart } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FieldErrors, FormMessage } from "@/components/ui/field";
import { IconTile, Tag } from "@/components/ui/ios";
import { NavBar } from "@/components/ui/screen";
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
export function MoveForm({ activities, date, planned: initialPlanned, initialActivity, backHref }: Props) {
  const router = useRouter();
  const [activity, setActivity] = useState(initialActivity);
  const [planned, setPlanned] = useState(initialPlanned);
  const [unit, setUnit] = useState<string>("min");
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const { state, pending, onSubmit, errors } = useActionForm(logMoveAction, () => router.push(backHref));

  function nextUnit() {
    setUnit((current) => MOVE_UNITS[(MOVE_UNITS.indexOf(current as (typeof MOVE_UNITS)[number]) + 1) % MOVE_UNITS.length]);
  }

  return (
    <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="unit" value={unit} />
      <input type="hidden" name="planned" value={planned ? "true" : "false"} />
      <NavBar
        left={<Link href={backHref}>Cancel</Link>}
        center={planned ? "Plan movement" : "Track movement"}
        right={
          <button type="submit" disabled={pending} className="font-semibold disabled:opacity-40">
            {pending ? "Saving…" : planned ? "Plan" : "Add"}
          </button>
        }
      />
      <div className="flex flex-col gap-4 pt-2">
        <div className="flex rounded-[9px] bg-fill p-[2px] text-[13px] font-semibold">
          {[false, true].map((option) => (
            <button
              key={String(option)}
              type="button"
              aria-pressed={planned === option}
              onClick={() => setPlanned(option)}
              className={`flex-1 rounded-[7px] py-1.5 ${planned === option ? "bg-card shadow-[0_2px_6px_rgba(0,0,0,0.08)]" : ""}`}
            >
              {option ? "Plan for later" : "Done"}
            </button>
          ))}
        </div>

        <div>
          <div className="card">
            <label className="row">
              <IconTile Icon={Heart} color={activity ? colorFor(activity) : "gray"} />
              <input
                name="activity"
                value={activity}
                onChange={(event) => setActivity(event.target.value)}
                placeholder="Walk, yoga, dancing…"
                aria-label="Activity"
                autoFocus={!initialActivity}
                className="h-11 min-w-0 flex-1 bg-transparent outline-none"
              />
            </label>
            <label className="row hairline">
              <IconTile Icon={Hash} color="gray" />
              <span className="flex-1">Amount</span>
              <input name="amount" inputMode="numeric" placeholder="optional" aria-label="Amount (optional)" className="w-20 bg-transparent text-right outline-none" />
              <button type="button" onClick={nextUnit} aria-label={`Unit: ${unit}. Tap to change`} className="w-12 text-left text-tint">
                {unit}
              </button>
            </label>
            <label className="row hairline">
              <IconTile Icon={Clock} color="blue" />
              <span className="flex-1">Time</span>
              <input type="time" name="time" value={time} onChange={(event) => setTime(event.target.value)} className="bg-transparent text-right text-soft outline-none" />
            </label>
          </div>
          <FieldErrors errors={errors.activity ?? errors.amount} />
        </div>

        {activities.length > 0 && (
          <section>
            <h2 className="section-label">Yours</h2>
            <div className="flex flex-wrap gap-1.5 px-1">
              {activities.map((choice) => (
                <button key={choice} type="button" onClick={() => setActivity(choice)} aria-pressed={activity === choice}>
                  <Tag color={colorFor(choice)} className={`capitalize ${activity === choice ? "ring-2 ring-tint" : ""}`}>
                    {choice}
                  </Tag>
                </button>
              ))}
            </div>
          </section>
        )}
        <FormMessage status={state.status} message={state.status === "error" ? state.message : undefined} />
      </div>
    </form>
  );
}
