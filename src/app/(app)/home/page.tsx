import { Pencil, SlidersHorizontal, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { CheckMark } from "@/components/ui/check";
import { Paper, Star, Tape } from "@/components/ui/paper";
import { PageHeader, Screen } from "@/components/ui/screen";
import { MicButton } from "@/features/assistant/mic-button";
import { getProgress } from "@/features/progress/queries";
import { db } from "@/lib/db";
import { formatDay } from "@/lib/dates";
import { userToday } from "@/lib/ownership";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = { title: "Home" };

// Home is a little scrapbook page: a note, your polaroid, your streak, and the mic.
export default async function HomePage() {
  const userId = await requireUserId();
  const today = await userToday(userId);
  const [progress, user] = await Promise.all([
    getProgress(userId, today),
    db.user.findUnique({ where: { id: userId }, select: { name: true, householdId: true } }),
  ]);
  // People you share food with (the dot on the people icon)
  const members = user?.householdId ? await db.user.count({ where: { householdId: user.householdId, NOT: { id: userId } } }) : 0;
  const firstName = (user?.name ?? "you").split(" ")[0].toLowerCase();

  return (
    <Screen>
      <PageHeader eyebrow={formatDay(today, { weekday: "short", day: "numeric", month: "short" }).replace(",", " ·")} title={`hi, ${firstName}.`}>
        <Link href="/settings#share" aria-label="Shared with your partner" className="icon-btn relative flex size-12 items-center justify-center">
          <Users className="size-5" strokeWidth={1.8} />
          {members > 0 && <span className="absolute -top-1 -right-1 size-3 rounded-full bg-terracotta" />}
        </Link>
        <Link href="/settings" aria-label="Settings" className="icon-btn flex size-12 items-center justify-center">
          <SlidersHorizontal className="size-5" strokeWidth={1.8} />
        </Link>
      </PageHeader>

      {/* Note + polaroid */}
      <div className="relative mt-6 h-[300px] shrink-0">
        <div className="paper absolute top-0 left-0 w-[62%] -rotate-3 border-l-2 border-terracotta/60 px-5 py-4">
          <p className="hand text-[22px] leading-[1.15] text-ink">
            every small log is a win.
            <br />
            {progress.streak > 1 ? `${progress.streak} days in a row — proud of you!` : progress.message.toLowerCase()}
          </p>
        </div>
        <Star className="absolute top-14 right-2 size-8 rotate-12" />
        <Star className="absolute top-[170px] left-6 size-14 -rotate-12" />
        <Star className="absolute top-[250px] left-[38%] size-8" />

        <div className="paper absolute top-20 right-1 w-[50%] rotate-3 p-2.5 pb-3">
          <Tape className="-top-2.5 left-1/2 -translate-x-1/2 -rotate-3" />
          <Link href="/avatar" aria-label="Edit your avatar" className="relative block aspect-square overflow-hidden bg-[#ebe6dc]">
            <span className="absolute top-3 right-3 size-12 rounded-full bg-white/60" />
            <Avatar config={progress.avatar} className="absolute inset-x-0 bottom-0 h-[92%] w-full" />
          </Link>
          <div className="mt-2 flex items-center justify-between">
            <span className="hand text-[20px] text-ink">me, day {progress.loggedDays}</span>
            <Link href="/avatar" aria-label="Edit your avatar" className="flex size-8 items-center justify-center rounded-full bg-ink text-on-ink">
              <Pencil className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Streak */}
      <Paper corner="terracotta" tape="top" className="mt-4 shrink-0 px-5 pt-5 pb-4">
        <div className="flex items-center gap-3">
          <span className="title text-[48px] text-terracotta">{progress.streak}</span>
          <div>
            <p className="text-[18px] font-semibold">day streak</p>
            <p className="font-mono text-[12px] text-ink-soft">
              {progress.loggedToday ? "today counts. see you tomorrow" : "log anything today to keep it"}
            </p>
          </div>
        </div>
        <div className="mt-4 flex justify-between">
          {progress.week.map((day) => (
            <div key={day.day} className="flex flex-col items-center gap-2">
              <span className="font-mono text-[11px] text-ink-soft">{formatDay(day.day, { weekday: "narrow" })}</span>
              {day.isToday && !day.logged ? (
                <span className="flex size-9 items-center justify-center rounded-full border-2 border-dashed border-terracotta font-mono text-[11px] text-terracotta">
                  {Number(day.day.slice(8))}
                </span>
              ) : (
                <CheckMark done={day.logged} className={day.future ? "opacity-40" : ""} />
              )}
            </div>
          ))}
        </div>
      </Paper>

      {/* Voice */}
      <div className="mt-6 flex shrink-0 items-center gap-4">
        <MicButton />
        <div className="relative">
          <svg viewBox="0 0 40 20" aria-hidden className="absolute -top-6 left-0 h-5 w-10 text-terracotta">
            <path d="M38 6 Q20 0 6 12 M6 12 L12 4 M6 12 L15 13" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
          </svg>
          <p className="hand text-[22px] text-ink">tap & tell me what to log</p>
          <p className="font-mono text-[12px] leading-snug text-ink-soft">&quot;oats for breakfast, walked 30 min&quot;</p>
        </div>
      </div>
    </Screen>
  );
}
