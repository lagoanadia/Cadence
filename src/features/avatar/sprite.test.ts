import { describe, expect, it } from "vitest";
import { buildSprite, DEFAULT_AVATAR, HEIGHT, normalizeAvatar, PALETTE, SKIN_TONES, WIDTH } from "./sprite";

describe("buildSprite", () => {
  it("returns a full 16×18 grid", () => {
    const grid = buildSprite(DEFAULT_AVATAR);
    expect(grid).toHaveLength(HEIGHT);
    expect(grid.every((row) => row.length === WIDTH)).toBe(true);
  });

  it("uses the chosen skin tone", () => {
    const grid = buildSprite({ ...DEFAULT_AVATAR, skin: 2 });
    expect(grid.flat()).toContain(SKIN_TONES[2]);
    expect(grid.flat()).not.toContain(SKIN_TONES[0]);
  });

  it("traces an outline around the shape", () => {
    const grid = buildSprite(DEFAULT_AVATAR);
    expect(grid.flat()).toContain(PALETTE.o);
    // The corner is far from everything, so it stays transparent
    expect(grid[17][0]).toBe("");
  });

  it("gives every combination a different picture than the default", () => {
    const base = JSON.stringify(buildSprite(DEFAULT_AVATAR));
    for (const part of ["face", "hair", "clothes"] as const) {
      expect(JSON.stringify(buildSprite({ ...DEFAULT_AVATAR, [part]: 1 }))).not.toBe(base);
    }
    expect(JSON.stringify(buildSprite({ ...DEFAULT_AVATAR, body: "m" }))).not.toBe(base);
  });
});

describe("normalizeAvatar", () => {
  it("clamps invalid values to safe defaults", () => {
    expect(normalizeAvatar({ body: "x", skin: 7, face: -1, hair: 1.5, clothes: "2" })).toEqual(DEFAULT_AVATAR);
  });

  it("keeps valid values", () => {
    expect(normalizeAvatar({ body: "m", skin: 1, face: 2, hair: 1, clothes: 2 })).toEqual({
      body: "m",
      skin: 1,
      face: 2,
      hair: 1,
      clothes: 2,
    });
  });
});
