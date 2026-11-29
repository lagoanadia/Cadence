"use client";

import { Copy } from "lucide-react";
import { useState, useTransition } from "react";
import { copyWeekAction } from "../actions";

type Props = {
  fromMonday: string;
  toMonday: string;
};

/** Reuses last week's meals as plans for the week on screen (only empty slots are filled). */
export function CopyWeekButton({ fromMonday, toMonday }: Props) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<string | null>(null);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const copied = await copyWeekAction(fromMonday, toMonday, false);
          setResult(copied > 0 ? `Copied ${copied} meals` : "Nothing new to copy");
        })
      }
      className="row w-full text-tint disabled:opacity-50"
    >
      <Copy className="size-[17px]" />
      {pending ? "Copying…" : (result ?? "Copy last week's meals")}
    </button>
  );
}
