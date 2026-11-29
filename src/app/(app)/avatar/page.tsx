import type { Metadata } from "next";
import { AvatarEditor } from "@/features/avatar/avatar-editor";
import { getProgress } from "@/features/progress/queries";
import { userToday } from "@/lib/ownership";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Avatar" };

export default async function AvatarPage() {
  const userId = await requireUserId();
  const [{ avatar }, user] = await Promise.all([getProgress(userId, await userToday(userId)), db.user.findUnique({ where: { id: userId }, select: { name: true } })]);
  return (
    <div className="mx-auto flex h-[calc(100dvh-83px)] w-full max-w-md flex-col px-4 pt-[max(0.5rem,env(safe-area-inset-top))] lg:h-dvh lg:max-w-4xl lg:px-12 lg:pt-10">
      <AvatarEditor name={user?.name ?? "You"} initial={avatar} />
    </div>
  );
}
