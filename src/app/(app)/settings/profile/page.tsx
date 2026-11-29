import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Paper } from "@/components/ui/paper";
import { PageHeader, Screen } from "@/components/ui/screen";
import { ProfileForm } from "@/features/tracking/settings-forms";
import { db } from "@/lib/db";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const userId = await requireUserId();
  const [user, settings] = await Promise.all([db.user.findUnique({ where: { id: userId }, select: { name: true } }), getUserSettings(userId)]);
  return (
    <Screen className="gap-5">
      <Link href="/settings" aria-label="Back to settings" className="icon-btn flex size-12 items-center justify-center">
        <ChevronLeft className="size-5" />
      </Link>
      <PageHeader eyebrow="settings" title="profile." />
      <Paper corner="lunch" className="px-5 pt-6 pb-5">
        <ProfileForm name={user?.name ?? ""} timezone={settings.timezone} />
      </Paper>
      <Link href="/avatar" className="hand text-[22px]">
        + change your avatar
      </Link>
    </Screen>
  );
}
