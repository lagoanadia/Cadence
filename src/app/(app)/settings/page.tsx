import { ChevronLeft, ChevronRight, Globe, Lock, Moon, Target, Users, Utensils } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Paper } from "@/components/ui/paper";
import { PageHeader, Screen } from "@/components/ui/screen";
import { normalizeAvatar } from "@/features/avatar/figure";
import { signOutAction } from "@/features/auth/actions";
import { listMembers } from "@/features/food/queries";
import { AppearanceToggle, GoalsForm, JoinHouseholdForm, MealModeToggle } from "@/features/tracking/settings-forms";
import { formatKg } from "@/features/weight/weight";
import { db } from "@/lib/db";
import { requireHouseholdId } from "@/lib/ownership";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

type RowProps = {
  Icon: typeof Lock;
  label: string;
  value?: string;
  href?: string;
  children?: React.ReactNode;
};

/** One settings line: a boxed icon, a label, and a value or a control below. */
function Row({ Icon, label, value, href, children }: RowProps) {
  const head = (
    <div className="flex items-center gap-3.5 py-3.5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-[4px] border-2 border-ink">
        <Icon className="size-[18px]" strokeWidth={1.8} />
      </span>
      <span className="flex-1 text-[17px]">{label}</span>
      {value && <span className="text-[15px] text-ink-soft">{value}</span>}
      {href && <ChevronRight className="size-5 text-ink-soft" />}
    </div>
  );
  return (
    <div className="border-b border-dashed border-line last:border-0">
      {href ? <Link href={href}>{head}</Link> : head}
      {children && <div className="pb-4">{children}</div>}
    </div>
  );
}

export default async function SettingsPage() {
  const userId = await requireUserId();
  const householdId = await requireHouseholdId(userId);
  const [settings, user, raw, household, members] = await Promise.all([
    getUserSettings(userId),
    db.user.findUnique({ where: { id: userId }, select: { name: true, email: true } }),
    db.userSettings.findUnique({ where: { userId }, select: { avatar: true } }),
    db.household.findUnique({ where: { id: householdId }, select: { inviteCode: true } }),
    listMembers(householdId),
  ]);
  const partners = members.filter((m) => m.id !== userId);
  const name = (user?.name ?? "you").toLowerCase();

  return (
    <Screen className="gap-5">
      <Link href="/home" aria-label="Back home" className="icon-btn flex size-12 items-center justify-center">
        <ChevronLeft className="size-5" />
      </Link>
      <PageHeader eyebrow="you" title="settings." />

      <Link href="/settings/profile">
        <Paper className="flex items-center gap-4 px-4 py-4">
          <span className="paper relative size-16 shrink-0 -rotate-3 bg-[#ebe6dc] p-1">
            <span className="relative block size-full overflow-hidden bg-[#ebe6dc]">
              <Avatar config={normalizeAvatar(raw?.avatar)} label="" className="absolute inset-x-0 bottom-0 h-[95%] w-full" />
            </span>
          </span>
          <span className="flex-1">
            <span className="title block text-[22px]">{name}</span>
            <span className="font-mono text-[12px] text-ink-soft">@{user?.email.split("@")[0]} · edit profile</span>
          </span>
          <ChevronRight className="size-5" />
        </Paper>
      </Link>

      <section>
        <p className="label-mono mb-2 px-1">account</p>
        <Paper corner="dinner" className="px-4">
          <Row Icon={Lock} label="password" value="••••••••" href="/settings/password" />
        </Paper>
      </section>

      <section>
        <p className="label-mono mb-2 px-1">preferences</p>
        <Paper corner="lunch" className="px-4">
          <Row Icon={Globe} label="language" value="english" />
          <Row Icon={Moon} label="appearance">
            <AppearanceToggle />
          </Row>
          <Row Icon={Utensils} label="meal mode">
            <MealModeToggle mode={settings.mealMode} />
          </Row>
          <Row Icon={Target} label="goals">
            <span id="goals" />
            <GoalsForm kcalGoal={settings.kcalGoal} weightGoal={settings.weightGoalTenths ? formatKg(settings.weightGoalTenths) : ""} />
          </Row>
        </Paper>
      </section>

      <section id="share">
        <p className="label-mono mb-2 px-1">shared food</p>
        <Paper corner="snack" className="px-4">
          <Row Icon={Users} label={partners.length ? `with ${partners.map((p) => p.name.toLowerCase()).join(", ")}` : "with your partner"}>
            <p className="mb-3 text-[14px] text-ink-soft">
              Meals and the shopping list are shared; weight and movement stay private. Your code:{" "}
              <span className="font-mono font-medium tracking-widest text-ink">{household?.inviteCode}</span>
            </p>
            <JoinHouseholdForm />
          </Row>
        </Paper>
      </section>

      <form action={signOutAction} className="flex justify-center pt-2">
        <button type="submit" className="text-[17px] font-semibold text-terracotta underline underline-offset-4">
          log out
        </button>
      </form>
    </Screen>
  );
}
