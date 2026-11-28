import { Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Screen } from "@/components/ui/screen";
import { MicButton } from "@/features/assistant/mic-button";
import { getProgress } from "@/features/progress/queries";
import { formatDay } from "@/lib/dates";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Home" };

// Home = the avatar + the voice button. Talking is the fastest way to log anything.
export default async function HomePage() {
  const userId = await requireUserId();
  const today = await userToday(userId);
  const progress = await getProgress(userId, today);

  return (
    <Screen className="items-center text-center">
      <div className="flex w-full items-center justify-between">
        <span className="text-[15px] font-semibold">Level {progress.level}</span>
        <span className="text-[15px] text-ink-soft">{formatDay(today, { weekday: "long", day: "numeric" })}</span>
        <Link href="/settings" aria-label="Settings" className="flex size-10 items-center justify-center text-ink-soft">
          <Settings className="size-5" />
        </Link>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center gap-4 py-4">
        <p className="relative shrink-0 rounded-[22px] bg-white px-4 py-2.5 text-[15px] font-semibold text-[#1d2b1b] shadow-[0_10px_30px_rgba(0,0,0,0.15)]">
          {progress.message}
          <span className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 bg-white" />
        </p>
        <Link href="/avatar" aria-label="Edit your avatar" className="flex min-h-0 w-full flex-1 justify-center transition active:scale-[0.98]">
          <Avatar config={progress.avatar} className="h-full max-h-[300px] w-auto drop-shadow-[0_16px_24px_rgba(40,70,30,0.18)]" />
        </Link>
        <div className="flex w-full max-w-[280px] shrink-0 flex-col gap-2">
          <div className="flex gap-1.5" aria-label={`This week: ${progress.week.filter((d) => d.logged).length} of 7 days logged`}>
            {progress.week.map((day) => (
              <span
                key={day.day}
                className={`h-2.5 flex-1 rounded-full ${day.logged ? "accent-glow" : day.future ? "bg-black/5" : "bg-black/10"} ${day.isToday ? "ring-2 ring-[var(--accent)] ring-offset-0" : ""}`}
              />
            ))}
          </div>
          <p className="text-[13px] text-ink-soft">
            {progress.streak > 0 ? `${progress.streak} day streak` : "A new streak starts today"}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-center gap-3">
        <MicButton />
        <p className="text-[14px] text-ink-soft">Tell me what you ate, weighed or did</p>
      </div>
    </Screen>
  );
}
