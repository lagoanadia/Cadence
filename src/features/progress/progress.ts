import { addDays, type DayKey } from "@/lib/dates";

// The avatar's "game": every day you log anything (food, weight, movement)
// counts. No punishment for missing days: the streak just starts again.

export const DAYS_PER_LEVEL = 5;

/**
 * Days in a row with something logged, ending today. If today has nothing
 * YET, the streak still counts up to yesterday (the day isn't over).
 */
export function currentStreak(days: Set<DayKey>, today: DayKey): number {
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

/** Level 1 at the start, +1 every few logged days. `progress` is 0-1 inside the level. */
export function levelFor(loggedDays: number): { level: number; progress: number } {
  return {
    level: 1 + Math.floor(loggedDays / DAYS_PER_LEVEL),
    progress: (loggedDays % DAYS_PER_LEVEL) / DAYS_PER_LEVEL,
  };
}

/** What the avatar says. Encouraging, never guilt, never about the body. */
export function avatarMessage(streak: number, loggedToday: boolean, movedThisWeek: number): string {
  if (!loggedToday && streak === 0) return "Tell me one thing you did today";
  if (!loggedToday) return `${streak} day streak, keep it going`;
  if (movedThisWeek >= 3) return `${movedThisWeek} days moved this week!`;
  if (streak >= 3) return `${streak} days in a row!`;
  return "Nice, today counts";
}
