import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Paper } from "@/components/ui/paper";
import { PageHeader, Screen } from "@/components/ui/screen";
import { PasswordForm } from "@/features/tracking/settings-forms";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Password" };

export default async function PasswordPage() {
  const userId = await requireUserId();
  const user = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  return (
    <Screen className="gap-5">
      <Link href="/settings" aria-label="Back to settings" className="icon-btn flex size-12 items-center justify-center">
        <ChevronLeft className="size-5" />
      </Link>
      <PageHeader eyebrow="settings" title="password." />
      <Paper corner="dinner" className="px-5 pt-6 pb-5">
        <PasswordForm hasPassword={Boolean(user?.passwordHash)} />
      </Paper>
    </Screen>
  );
}
