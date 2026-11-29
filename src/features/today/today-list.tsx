"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { CheckBox, Tag, type TagColor } from "@/components/ui/ios";
import { toggleEatenAction } from "@/features/food/actions";
import { toggleMoveDoneAction } from "@/features/tracking/actions";

export type TodayItem = {
  key: string;
  kind: "meal" | "move" | "weight";
  id: string;
  label: string;
  note: string | null;
  tag: string;
  color: TagColor;
  done: boolean;
};

type Props = {
  items: TodayItem[];
};

/**
 * Everything for today in one Notion-style checklist: meals, movement and the
 * weigh-in. Ticking a meal marks it eaten; ticking a movement marks it done;
 * the weigh-in opens the weight screen.
 */
export function TodayList({ items }: Props) {
  const [optimistic, setOptimistic] = useOptimistic(items, (current, key: string) =>
    current.map((item) => (item.key === key ? { ...item, done: !item.done } : item)),
  );
  const [, startTransition] = useTransition();

  function toggle(item: TodayItem) {
    startTransition(async () => {
      setOptimistic(item.key);
      if (item.kind === "meal") await toggleEatenAction(item.id, !item.done);
      if (item.kind === "move") await toggleMoveDoneAction(item.id, !item.done);
    });
  }

  return (
    <div className="card">
      {optimistic.map((item, i) => {
        const body = (
          <>
            <CheckBox checked={item.done} />
            <span className={`min-w-0 flex-1 truncate text-left ${item.done ? "text-soft line-through" : ""}`}>
              {item.label}
              {item.note && <span className="text-[13px] text-soft no-underline"> · {item.note}</span>}
            </span>
            <Tag color={item.color}>{item.tag}</Tag>
          </>
        );
        const classes = `row w-full ${i > 0 ? "hairline-full" : ""}`;
        return item.kind === "weight" ? (
          <Link key={item.key} href="/weight" className={classes}>
            {body}
          </Link>
        ) : (
          <button key={item.key} type="button" onClick={() => toggle(item)} aria-pressed={item.done} className={classes}>
            {body}
          </button>
        );
      })}
      {optimistic.length === 0 && <p className="row text-soft">Nada todavía hoy. Cuéntame qué has hecho.</p>}
    </div>
  );
}
