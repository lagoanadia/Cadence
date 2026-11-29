import type { Metadata } from "next";
import { Screen } from "@/components/ui/screen";
import { ShareButton } from "@/components/ui/share-button";
import { MealsTabs } from "@/features/food/components/meals-tabs";
import { ShoppingList } from "@/features/food/components/shopping-list";
import { listMembers, listShopping } from "@/features/food/queries";
import { requireHouseholdId } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Lista de la compra" };

export default async function ShoppingPage() {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  const [items, members] = await Promise.all([listShopping(householdId), listMembers(householdId)]);
  const toBuy = items.filter((item) => !item.done);
  const partners = members.filter((m) => m.id !== userId).map((m) => m.name);

  return (
    <Screen
      title="Comidas"
      nav={{
        right: <ShareButton title="Lista de la compra" text={toBuy.map((i) => `- ${i.name}${i.quantity ? ` (${i.quantity})` : ""}`).join("\n")} />,
      }}
    >
      <MealsTabs active="shopping" toBuy={toBuy.length} />
      <ShoppingList items={items} />
      {partners.length > 0 && <p className="text-center text-[12px] text-soft">Compartida con {partners.join(", ")}</p>}
    </Screen>
  );
}
