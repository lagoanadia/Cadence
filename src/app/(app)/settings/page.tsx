import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { signOutAction } from "@/features/auth/actions";
import { listMembers } from "@/features/food/queries";
import { JoinHouseholdForm, SettingsForm } from "@/features/tracking/settings-forms";
import { db } from "@/lib/db";
import { requireHouseholdId } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  const [settings, household, members] = await Promise.all([
    getUserSettings(userId),
    db.household.findUnique({ where: { id: householdId }, select: { inviteCode: true } }),
    listMembers(householdId),
  ]);
  const partners = members.filter((m) => m.id !== userId);

  return (
    <Screen className="gap-7">
      <h1 className="text-[17px] font-semibold">Settings</h1>

      <SettingsForm kcalGoal={settings.kcalGoal} timezone={settings.timezone} />

      <section className="tile flex flex-col gap-3 p-4">
        <h2 className="text-[17px] font-semibold">
          Shared food
          <span className="block text-[14px] font-normal text-ink-soft">
            {partners.length > 0
              ? `You share meals and shopping with ${partners.map((p) => p.name).join(", ")}.`
              : "Share meals and the shopping list with your partner. Weight and movement stay private."}
          </span>
        </h2>
        <p className="text-[14px] text-ink-soft">
          Your code: <span className="font-semibold tracking-widest text-ink tabular">{household?.inviteCode}</span>
        </p>
        <JoinHouseholdForm />
      </section>

      <form action={signOutAction} className="mt-auto">
        <Button type="submit" variant="dark" className="w-full">
          Log out
        </Button>
      </form>
    </Screen>
  );
}
