import type { Metadata } from "next";
import { Screen } from "@/components/ui/screen";
import { SegmentedLinks } from "@/components/ui/segmented-links";
import { ShoppingList } from "@/features/food/components/shopping-list";
import { listShopping } from "@/features/food/queries";
import { requireHouseholdId } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Shopping" };

export default async function ShoppingPage() {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  const items = await listShopping(householdId);
  const toGet = items.filter((item) => !item.done).length;

  return (
    <Screen>
      <SegmentedLinks
        items={[
          { href: "/food", label: "Meals", active: false },
          { href: "/food/shopping", label: "Shopping", active: true },
        ]}
      />
      <div className="flex flex-col items-center py-10 text-center">
        <p className="hero-number text-[76px]">{toGet}</p>
        <p className="mt-3 text-[15px] font-medium text-ink-soft">{toGet === 1 ? "thing to get" : "things to get"}</p>
      </div>
      <ShoppingList items={items} />
    </Screen>
  );
}
