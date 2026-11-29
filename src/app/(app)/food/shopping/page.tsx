import type { Metadata } from "next";
import { Screen } from "@/components/ui/screen";
import { ShareButton } from "@/components/ui/share-button";
import { ShoppingList } from "@/features/food/components/shopping-list";
import { listMembers, listShopping } from "@/features/food/queries";
import { requireHouseholdId } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Shopping" };

export default async function ShoppingPage() {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  const [items, members] = await Promise.all([listShopping(householdId), listMembers(householdId)]);
  const toBuy = items.filter((item) => !item.done);
  const partners = members.filter((m) => m.id !== userId).map((m) => m.name);

  return (
    <Screen
      title="Shopping"
      subtitle={`${toBuy.length} to buy${partners.length ? ` · shared with ${partners.join(", ")}` : ""}`}
      nav={{
        back: { href: "/food", label: "Meals" },
        right: <ShareButton title="Shopping list" text={toBuy.map((i) => `- ${i.name}${i.quantity ? ` (${i.quantity})` : ""}`).join("\n")} />,
      }}
    >
      <ShoppingList items={items} />
    </Screen>
  );
}
