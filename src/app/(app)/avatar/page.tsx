import type { Metadata } from "next";
import { Screen } from "@/components/ui/screen";
import { AvatarEditor } from "@/features/avatar/avatar-editor";
import { getProgress } from "@/features/progress/queries";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Avatar" };

export default async function AvatarPage() {
  const userId = await requireUserId();
  const { avatar } = await getProgress(userId, await userToday(userId));
  return (
    <Screen>
      <AvatarEditor initial={avatar} />
    </Screen>
  );
}
