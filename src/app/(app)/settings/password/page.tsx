import type { Metadata } from "next";
import { Screen } from "@/components/ui/screen";
import { PasswordForm } from "@/features/tracking/settings-forms";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Password" };

export default async function PasswordPage() {
  const userId = await requireUserId();
  const user = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  return (
    <Screen title="Password" nav={{ back: { href: "/settings", label: "Settings" } }}>
      <PasswordForm hasPassword={Boolean(user?.passwordHash)} />
    </Screen>
  );
}
