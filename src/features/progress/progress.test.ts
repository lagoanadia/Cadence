import { describe, expect, it } from "vitest";
import { avatarMessage, currentStreak, levelFor } from "./progress";

describe("currentStreak", () => {
  const days = new Set(["2026-11-25", "2026-11-26", "2026-11-27"]);

  it("counts consecutive days up to yesterday when today is still empty", () => {
    expect(currentStreak(days, "2026-11-28")).toBe(3);
  });

  it("includes today once it's logged", () => {
    expect(currentStreak(new Set([...days, "2026-11-28"]), "2026-11-28")).toBe(4);
  });

  it("restarts after a gap", () => {
    expect(currentStreak(days, "2026-11-30")).toBe(0);
  });
});

describe("levelFor", () => {
  it("goes up every 5 logged days", () => {
    expect(levelFor(0)).toEqual({ level: 1, progress: 0 });
    expect(levelFor(7)).toEqual({ level: 2, progress: 0.4 });
  });
});

describe("avatarMessage", () => {
  it("is encouraging in every case", () => {
    expect(avatarMessage(0, false, 0)).toBe("Cuéntame una cosa que hayas hecho hoy");
    expect(avatarMessage(4, false, 0)).toBe("4 días seguidos, ¡sigue así!");
    expect(avatarMessage(4, true, 3)).toBe("¡3 días moviéndote esta semana!");
    expect(avatarMessage(1, true, 0)).toBe("Bien, hoy cuenta");
  });
});
