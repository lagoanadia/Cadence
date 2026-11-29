import { Apple, Coffee, Salad, Soup } from "lucide-react";
import { IconTile, type TagColor } from "@/components/ui/ios";
import type { MealSlotKey } from "../kcal";

const ICONS = { BREAKFAST: Coffee, SNACK: Apple, LUNCH: Salad, DINNER: Soup };

/** Each meal slot has one color (coral, matcha, cream; grey for snacks), used for its tag and its icon. */
export const SLOT_COLOR: Record<MealSlotKey, TagColor> = {
  BREAKFAST: "orange",
  SNACK: "gray",
  LUNCH: "green",
  DINNER: "yellow",
};

type Props = {
  slot: MealSlotKey;
  size?: "sm" | "lg";
};

export function MealIcon({ slot, size = "sm" }: Props) {
  return <IconTile Icon={ICONS[slot]} color={SLOT_COLOR[slot]} size={size} />;
}
