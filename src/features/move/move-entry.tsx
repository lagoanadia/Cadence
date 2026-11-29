"use client";

import { Bike, Dumbbell, Footprints, Heart, type LucideIcon, Music, Waves } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { CheckBox, IconTile, Tag } from "@/components/ui/ios";
import { deleteMoveAction, toggleMoveDoneAction } from "@/features/tracking/actions";
import { colorFor } from "./colors";

type Props = {
  id: string;
  activity: string;
  detail: string;
  done: boolean;
  divider: boolean;
};

/** A friendly icon for common activities; a heart for anything else. */
function iconFor(activity: string): LucideIcon {
  if (/walk|run|hike|caminar|correr|paseo/.test(activity)) return Footprints;
  if (/weight|gym|pesas|fuerza/.test(activity)) return Dumbbell;
  if (/bike|cycl|bici/.test(activity)) return Bike;
  if (/swim|nadar|piscina/.test(activity)) return Waves;
  if (/danc|baile|bailar/.test(activity)) return Music;
  return Heart;
}

/** One movement: tick it when done; planned ones show a "Planned" tag. Long-press is not needed: there's a delete. */
export function MoveEntry({ id, activity, detail, done, divider }: Props) {
  const [isDone, setDone] = useOptimistic(done);
  const [pending, startTransition] = useTransition();
  const color = colorFor(activity);

  return (
    <li className={`row py-2 ${divider ? "hairline" : ""} ${pending ? "opacity-70" : ""}`}>
      <IconTile Icon={iconFor(activity)} color={color} />
      <span className="min-w-0 flex-1">
        <span className="block truncate capitalize">{activity}</span>
        {detail && <span className="block truncate text-[13px] text-soft">{detail}</span>}
      </span>
      {!isDone && <Tag color={color}>Planificado</Tag>}
      <button
        type="button"
        onClick={() =>
          startTransition(async () => {
            setDone(!isDone);
            await toggleMoveDoneAction(id, !isDone);
          })
        }
        aria-pressed={isDone}
        aria-label={isDone ? `Marcar ${activity} como planificado` : `He hecho ${activity}`}
        className="-m-2 p-2"
      >
        <CheckBox checked={isDone} />
      </button>
      <button type="button" onClick={() => startTransition(() => deleteMoveAction(id))} aria-label={`Borrar ${activity}`} className="-mr-2 px-1 text-[20px] leading-none text-faint">
        ×
      </button>
    </li>
  );
}
