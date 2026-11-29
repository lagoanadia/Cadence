"use client";

import { X } from "lucide-react";
import { useTransition } from "react";
import { deleteMoveAction } from "@/features/tracking/actions";
import { colorFor } from "./colors";

type Props = {
  id: string;
  activity: string;
  amount: string;
};

export function MoveEntry({ id, activity, amount }: Props) {
  const [pending, startTransition] = useTransition();
  return (
    <li className={`paper flex items-center gap-2 py-2 pr-1.5 pl-3.5 text-[15px] ${pending ? "opacity-50" : ""}`}>
      <span className="size-2.5 rounded-full" style={{ background: colorFor(activity) }} />
      <span className="font-semibold capitalize">{activity}</span>
      {amount && <span className="text-ink-soft">{amount}</span>}
      <button type="button" onClick={() => startTransition(() => deleteMoveAction(id))} aria-label={`Delete ${activity}`} className="flex size-7 items-center justify-center rounded-full text-ink-faint">
        <X className="size-4" />
      </button>
    </li>
  );
}
