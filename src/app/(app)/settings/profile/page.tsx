import type { Metadata } from "next";
import { Row } from "@/components/ui/ios";
import { Screen } from "@/components/ui/screen";
import { ProfileForm } from "@/features/tracking/settings-forms";
import { db } from "@/lib/db";
import { getUserSettings, requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const userId = await requireUserId();
  const [user, settings] = await Promise.all([db.user.findUnique({ where: { id: userId }, select: { name: true } }), getUserSettings(userId)]);
  return (
    <Screen title="Profile" nav={{ back: { href: "/settings", label: "Settings" } }}>
      <ProfileForm name={user?.name ?? ""} timezone={settings.timezone} />
      <div className="card">
        <Row href="/avatar" chevron>
          <span className="flex-1">Edit avatar</span>
        </Row>
      </div>
    </Screen>
  );
}
