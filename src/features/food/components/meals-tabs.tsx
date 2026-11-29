import { SegmentedLinks } from "@/components/ui/ios";

type Props = {
  active: "week" | "shopping";
  toBuy: number;
};

/** The two views of the Meals page: the week of meals and the shared shopping list. */
export function MealsTabs({ active, toBuy }: Props) {
  return (
    <SegmentedLinks
      items={[
        { href: "/food", label: "Semana", active: active === "week" },
        { href: "/food/shopping", label: toBuy > 0 ? `Lista de la compra · ${toBuy}` : "Lista de la compra", active: active === "shopping" },
      ]}
    />
  );
}
