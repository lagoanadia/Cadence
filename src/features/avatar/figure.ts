// The avatar: a soft, "clay toy" character drawn in SVG (see components/ui/avatar.tsx).
// This file is the pure part: the options, the config type and color helpers.
// No React and no DB, so it's unit-tested.

export const AVATAR_OPTIONS = {
  body: ["f", "m"],
  skin: ["#ffe1cc", "#f3c39d", "#d9a079", "#a86f4a", "#6e4430"],
  hairStyle: ["short", "curly", "long", "bun", "bob"],
  hairColor: ["#3b2418", "#7a4a2a", "#c99555", "#1d1a1a", "#a8442a"],
  eyes: ["round", "happy", "sleepy"],
  glasses: ["none", "round", "square"],
  top: ["#6f8f78", "#5fbf4a", "#ece6d6", "#3d4a5c", "#c0644a"],
  bottomStyle: ["shorts", "pants", "skirt"],
  bottom: ["#8a8574", "#3d4a5c", "#2b2b2b", "#6f8f78"],
  shoes: ["#efe3c4", "#ffffff", "#3a3a3a", "#5fbf4a"],
  accessory: ["none", "bag"],
} as const;

export type AvatarPart = keyof typeof AVATAR_OPTIONS;
/** Each part stores the INDEX of the chosen option. */
export type AvatarConfig = Record<AvatarPart, number>;

export const DEFAULT_AVATAR: AvatarConfig = {
  body: 0,
  skin: 0,
  hairStyle: 1,
  hairColor: 0,
  eyes: 0,
  glasses: 0,
  top: 0,
  bottomStyle: 0,
  bottom: 0,
  shoes: 0,
  accessory: 1,
};

/** Anything from the DB or the browser becomes a valid config: unknown or out-of-range values fall back. */
export function normalizeAvatar(input: unknown): AvatarConfig {
  const source = typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
  const config = { ...DEFAULT_AVATAR };
  for (const part of Object.keys(AVATAR_OPTIONS) as AvatarPart[]) {
    const value = source[part];
    if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value < AVATAR_OPTIONS[part].length) {
      config[part] = value;
    }
  }
  return config;
}

/** The chosen option itself (a color or a style name). */
export function pick<P extends AvatarPart>(config: AvatarConfig, part: P): (typeof AVATAR_OPTIONS)[P][number] {
  return AVATAR_OPTIONS[part][config[part]];
}

/** Mixes a hex color with white (amount > 0) or black (amount < 0). Used for clay-like highlights and shadows. */
export function shade(hex: string, amount: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const target = amount > 0 ? 255 : 0;
  const t = Math.min(1, Math.abs(amount));
  const mix = (c: number) => Math.round(c + (target - c) * t);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(mix);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** A short stable id for a config, so SVG gradient ids don't clash between different avatars on one page. */
export function avatarKey(config: AvatarConfig): string {
  return (Object.keys(AVATAR_OPTIONS) as AvatarPart[]).map((part) => config[part]).join("");
}

type Point = [number, number];

/** Turns points into one smooth closed curve (Catmull-Rom → cubic Bézier), so blobs have no corners. */
export function smoothPath(points: Point[]): string {
  const n = points.length;
  const at = (i: number) => points[(i + n) % n];
  let d = `M${at(0)[0].toFixed(1)} ${at(0)[1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return `${d} Z`;
}

/**
 * Curly hair as ONE shape: an ellipse whose edge ripples in and out (a sine
 * wave around the outline), smoothed into a single curve. `bumps` = number of
 * curls around the edge, `depth` = how deep each curl goes.
 */
export function wavyBlob(cx: number, cy: number, rx: number, ry: number, bumps: number, depth: number, samples = 120): string {
  const points: Point[] = [];
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    // |sin| makes round lobes with small dips between them, like curls
    const wobble = 1 + depth * (Math.abs(Math.sin((t * bumps) / 2)) - 0.5);
    points.push([cx + Math.cos(t) * rx * wobble, cy + Math.sin(t) * ry * wobble]);
  }
  return smoothPath(points);
}

/** A random avatar: every part gets a random option. `random` is injectable so tests are deterministic. */
export function randomAvatar(random: () => number = Math.random): AvatarConfig {
  const config = { ...DEFAULT_AVATAR };
  for (const part of Object.keys(AVATAR_OPTIONS) as AvatarPart[]) {
    config[part] = Math.floor(random() * AVATAR_OPTIONS[part].length);
  }
  return config;
}
