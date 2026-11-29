"use client";

import { X } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { CheckMark } from "@/components/ui/check";
import { deleteMoveAction, toggleMoveDoneAction } from "@/features/tracking/actions";
import { colorFor } from "./colors";

type Props = {
  id: string;
  activity: string;
  detail: string;
  done: boolean;
};

/** One movement: a check when done, a "planned" stamp when not (tap it once you did it). */
export function MoveEntry({ id, activity, detail, done }: Props) {
  const [isDone, setDone] = useOptimistic(done);
  const [pending, startTransition] = useTransition();
  const color = colorFor(activity);

  function toggle() {
    startTransition(async () => {
      setDone(!isDone);
      await toggleMoveDoneAction(id, !isDone);
    });
  }

  return (
    <li className={`paper relative flex items-center gap-3 py-4 pr-3 pl-6 ${pending ? "opacity-70" : ""}`}>
      <span aria-hidden className="absolute top-0 left-0 size-6" style={{ background: color, clipPath: "polygon(0 0, 100% 0, 0 100%)" }} />
      <div className="min-w-0 flex-1">
        <p className="title text-[20px] lowercase">{activity}</p>
        {detail && <p className="mt-1 font-mono text-[12px] tracking-[0.06em] text-ink-soft uppercase">{detail}</p>}
      </div>
      {isDone ? (
        <button type="button" onClick={toggle} aria-label={`Mark ${activity} as planned`}>
          <CheckMark done />
        </button>
      ) : (
        <button
          type="button"
          onClick={toggle}
          aria-label={`I did ${activity}`}
          className="-rotate-3 border-2 px-3 py-1 font-mono text-[13px] tracking-[0.12em] uppercase"
          style={{ borderColor: color, color }}
        >
          planned
        </button>
      )}
      <button type="button" onClick={() => startTransition(() => deleteMoveAction(id))} aria-label={`Delete ${activity}`} className="flex size-7 items-center justify-center text-ink-faint">
        <X className="size-4" />
      </button>
    </li>
  );
}
