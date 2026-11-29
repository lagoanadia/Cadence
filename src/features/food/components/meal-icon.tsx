import { Apple, Coffee, Salad, Soup } from "lucide-react";
import type { MealSlotKey } from "../kcal";

const ICONS = { BREAKFAST: Coffee, SNACK: Apple, LUNCH: Salad, DINNER: Soup };
const COLORS: Record<MealSlotKey, string> = {
  BREAKFAST: "var(--c-breakfast)",
  SNACK: "var(--c-snack)",
  LUNCH: "var(--c-lunch)",
  DINNER: "var(--c-dinner)",
};

type Props = {
  slot: MealSlotKey;
  size?: "md" | "lg";
};

/** The round "plate" with a little icon in the meal's color. */
export function MealIcon({ slot, size = "md" }: Props) {
  const Icon = ICONS[slot];
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-white shadow-[0_2px_10px_rgba(60,50,30,0.15)] ${size === "lg" ? "size-36" : "size-14"}`}
      style={{ color: COLORS[slot] }}
    >
      <Icon className={size === "lg" ? "size-14" : "size-6"} strokeWidth={1.8} />
    </span>
  );
}

export const SLOT_CORNER = { BREAKFAST: "breakfast", SNACK: "snack", LUNCH: "lunch", DINNER: "dinner" } as const;
export { COLORS as SLOT_COLORS };
