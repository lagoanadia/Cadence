import type { Metadata } from "next";
import { AvatarEditor } from "@/features/avatar/avatar-editor";
import { getProgress } from "@/features/progress/queries";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Avatar" };

export default async function AvatarPage() {
  const userId = await requireUserId();
  const { avatar } = await getProgress(userId, await userToday(userId));
  return (
    <div className="mx-auto flex h-[calc(100dvh-83px)] w-full max-w-md flex-col px-4 pt-[max(0.5rem,env(safe-area-inset-top))]">
      <AvatarEditor initial={avatar} />
    </div>
  );
}
