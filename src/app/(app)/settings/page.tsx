import { Globe, Lock, Moon, Utensils, Settings2, Users } from "lucide-react";
import type { Metadata } from "next";
import { Avatar } from "@/components/ui/avatar";
import { IconTile, Row } from "@/components/ui/ios";
import { Screen } from "@/components/ui/screen";
import { normalizeAvatar } from "@/features/avatar/figure";
import { signOutAction } from "@/features/auth/actions";
import { listMembers } from "@/features/food/queries";
import { AppearanceToggle, GoalsForm, JoinHouseholdForm, MealModeToggle, PartnerKcalToggle } from "@/features/tracking/settings-forms";
import { formatKg } from "@/features/weight/weight";
import { db } from "@/lib/db";
import { requireHouseholdId } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  const [settings, user, raw, household, members] = await Promise.all([
    getUserSettings(userId),
    db.user.findUnique({ where: { id: userId }, select: { name: true } }),
    db.userSettings.findUnique({ where: { userId }, select: { avatar: true } }),
    db.household.findUnique({ where: { id: householdId }, select: { inviteCode: true } }),
    listMembers(householdId),
  ]);
  const partners = members.filter((m) => m.id !== userId);

  return (
    <Screen icon={Settings2} title="Settings" nav={{ back: { href: "/home", label: "Today" } }}>
      <div className="card">
        <Row href="/settings/profile" chevron className="min-h-16 py-2.5">
          <span className="size-11 shrink-0 overflow-hidden rounded-full bg-[#e9e5dc]">
            <Avatar config={normalizeAvatar(raw?.avatar)} label="" className="size-full" />
          </span>
          <span className="flex-1">
            <span className="block font-semibold">{user?.name ?? "You"}</span>
            <span className="block text-[13px] text-soft">Profile, avatar</span>
          </span>
        </Row>
      </div>

      <div className="card">
        <Row href="/settings/password" chevron>
          <IconTile Icon={Lock} color="gray" />
          <span className="flex-1">Password</span>
        </Row>
        <Row divider>
          <IconTile Icon={Globe} color="blue" />
          <span className="flex-1">Language</span>
          <span className="text-[15px] text-soft">English</span>
        </Row>
        <Row divider>
          <IconTile Icon={Moon} color="gray" />
          <span className="flex-1">Appearance</span>
          <AppearanceToggle />
        </Row>
        <Row divider>
          <IconTile Icon={Utensils} color="orange" />
          <span className="flex-1">Meals</span>
          <MealModeToggle mode={settings.mealMode} />
        </Row>
        {settings.mealMode === "kcal" && partners.length > 0 && (
          <Row divider>
            <IconTile Icon={Users} color="purple" />
            <span className="min-w-0 flex-1 truncate">{partners[0].name} sees</span>
            <PartnerKcalToggle partnerKcal={settings.partnerKcal} />
          </Row>
        )}
      </div>

      <section id="goals">
        <h2 className="section-label">Goals</h2>
        <GoalsForm kcalGoal={settings.kcalGoal} weightGoal={settings.weightGoalTenths ? formatKg(settings.weightGoalTenths) : ""} />
      </section>

      <section id="share">
        <h2 className="section-label">Shared food{partners.length ? ` · with ${partners.map((p) => p.name).join(", ")}` : ""}</h2>
        <JoinHouseholdForm />
        <p className="px-4 pt-1.5 text-[13px] text-soft">
          Meals and shopping are shared; weight and movement stay private. Your code:{" "}
          <span className="font-semibold tracking-wider text-ink">{household?.inviteCode}</span>
        </p>
      </section>

      <form action={signOutAction} className="card">
        <button type="submit" className="row w-full justify-center text-danger">
          Log out
        </button>
      </form>
    </Screen>
  );
}
