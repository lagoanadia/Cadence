import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Screen } from "@/components/ui/screen";
import { ShareButton } from "@/components/ui/share-button";
import { ShoppingList } from "@/features/food/components/shopping-list";
import { listShopping } from "@/features/food/queries";
import { requireHouseholdId } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Shopping list" };

export default async function ShoppingPage() {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  const items = await listShopping(householdId);
  const toBuy = items.filter((item) => !item.done);

  return (
    <Screen>
      <div className="flex items-center justify-between">
        <Link href="/food" aria-label="Back to meals" className="icon-btn flex size-12 items-center justify-center">
          <ChevronLeft className="size-5" />
        </Link>
        <ShareButton title="Shopping list" text={toBuy.map((i) => `- ${i.name}${i.quantity ? ` (${i.quantity})` : ""}`).join("\n")} />
      </div>
      <h1 className="title mt-5 text-[40px]">shopping list.</h1>
      <p className="label-mono mt-1">
        {toBuy.length} to buy · {items.length - toBuy.length} done · shared
      </p>
      <ShoppingList items={items} />
    </Screen>
  );
}
