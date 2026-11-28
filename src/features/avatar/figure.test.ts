import { describe, expect, it } from "vitest";
import { AVATAR_OPTIONS, avatarKey, DEFAULT_AVATAR, normalizeAvatar, pick, shade, wavyBlob } from "./figure";

describe("normalizeAvatar", () => {
  it("falls back to defaults for junk", () => {
    expect(normalizeAvatar(null)).toEqual(DEFAULT_AVATAR);
    expect(normalizeAvatar({ skin: 99, hairStyle: -1, eyes: 1.5, top: "2" })).toEqual(DEFAULT_AVATAR);
  });

  it("keeps valid choices", () => {
    expect(normalizeAvatar({ skin: 3, glasses: 1 })).toMatchObject({ skin: 3, glasses: 1, hairStyle: DEFAULT_AVATAR.hairStyle });
  });
});

describe("pick", () => {
  it("returns the chosen option", () => {
    expect(pick({ ...DEFAULT_AVATAR, hairStyle: 2 }, "hairStyle")).toBe("long");
    expect(pick(DEFAULT_AVATAR, "skin")).toBe(AVATAR_OPTIONS.skin[0]);
  });
});

describe("shade", () => {
  it("lightens towards white and darkens towards black", () => {
    expect(shade("#808080", 1)).toBe("#ffffff");
    expect(shade("#808080", -1)).toBe("#000000");
    expect(shade("#808080", 0)).toBe("#808080");
  });
});

describe("avatarKey", () => {
  it("differs when any choice differs", () => {
    expect(avatarKey(DEFAULT_AVATAR)).not.toBe(avatarKey({ ...DEFAULT_AVATAR, shoes: 2 }));
  });
});

describe("wavyBlob / smoothPath", () => {
  it("draws one closed curve made only of smooth Bézier segments", () => {
    const d = wavyBlob(100, 90, 60, 60, 14, 0.12);
    expect(d.startsWith("M")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
    expect(d).not.toContain("L"); // no straight lines = no corners
    expect(d.match(/C/g)).toHaveLength(120);
  });
});
