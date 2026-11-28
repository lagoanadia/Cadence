// The pixel avatar, built from layers on a 16×18 grid.
// Pure logic (no React, no DB) so it can be unit-tested and reused anywhere.
//
// How it works: we "paint" letters into a grid (s = skin, h = hair, c = clothes…),
// then trace a dark outline around everything automatically, so each part only
// has to describe its filled shape.

export const AVATAR_BODIES = ["f", "m"] as const;
export type AvatarBody = (typeof AVATAR_BODIES)[number];

export type AvatarConfig = {
  body: AvatarBody;
  skin: number; // 0-2
  face: number; // 0-2
  hair: number; // 0-2
  clothes: number; // 0-2
};

export const OPTION_COUNT = 3;
export const DEFAULT_AVATAR: AvatarConfig = { body: "f", skin: 0, face: 0, hair: 0, clothes: 0 };

export const WIDTH = 16;
export const HEIGHT = 18;

// A grid cell holds one of these codes ("" = transparent)
type Cell = "" | "o" | "e" | "w" | "b" | "m" | "s" | "h" | "H" | "g" | "G" | "l";
type Grid = Cell[][];
type Rows = Record<number, string>;

const HEAD: Rows = {
  2: "     ssssss",
  3: "    ssssssss",
  4: "   ssssssssss",
  5: "   ssssssssss",
  6: "   ssssssssss",
  7: "   ssssssssss",
  8: "   ssssssssss",
  9: "   ssssssssss",
  10: "    ssssssss",
  11: "     ssssss",
  12: "       ss",
};

const BODY: Rows = {
  13: "    cccccccc",
  14: "  cccccccccccc",
  15: "  cccccccccccc",
  16: "  cccccccccccc",
  17: "  cccccccccccc",
};

// Hair styles per body type: f = long, curly, buns · m = short, spiky, curly
const HAIR: Record<AvatarBody, Rows[]> = {
  f: [
    { 1: "     hhhhhh", 2: "    hhhhhhhh", 3: "   hhhhhhhhhh", 4: "   hhhhhhhhhh", 5: "   hh      hh", 6: "  hh        hh", 7: "  hh        hh", 8: "  hh        hh", 9: "  hh        hh", 10: "  hh        hh", 11: "  hh        hh", 12: "  hh        hh", 13: "  hh        hh", 14: "  hh        hh" },
    { 0: "   hH hhHh hH", 1: "  hhhhhhhhhhhh", 2: " hhHhhhhhhhHhhh", 3: " hhhhhHhhhhhhhh", 4: " hHh hhHhhh hHh", 5: " hhh        hhh", 6: "  hH        Hh", 7: " hhh        hhh", 8: " hHh        hHh", 9: "  hh        hh", 10: " hhH        Hhh", 11: " hhh        hhh", 12: "  hH        Hh", 13: "   h        h" },
    { 0: "  hhh      hhh", 1: "  hhhhhhhhhhhh", 2: "   hhhhhhhhhh", 3: "   hhhhhhhhhh", 4: "   h hhhhhh h", 5: "   h        h" },
  ],
  m: [
    { 1: "     hhhhhh", 2: "    hhhhhhhh", 3: "   hhhhhhhhhh", 4: "   hh hhhh hh", 5: "   h        h" },
    { 0: "    h h h h h", 1: "    hhhhhhhhh", 2: "   hhhhhhhhhh", 3: "   hhhhhhhhhh", 4: "   hhhhhhhhhh", 5: "   h        h" },
    { 0: "     hH hH hH", 1: "    hhhhhhhhhh", 2: "  hhHhhhhhhHhh", 3: "  hhhhhHhhhhhh", 4: "  hh hH hh hhh", 5: "  hh        hh", 6: "  h          h" },
  ],
};

// Faces: [row, column, color]. e = eye/ink, w = shine, b = blush, m = mouth
const FACES: [number, number, Cell][][] = [
  // happy round eyes
  [[6, 5, "w"], [6, 6, "e"], [7, 5, "e"], [7, 6, "e"], [6, 9, "w"], [6, 10, "e"], [7, 9, "e"], [7, 10, "e"], [9, 7, "e"], [9, 8, "e"], [8, 4, "b"], [8, 11, "b"]],
  // ^^ smiling eyes
  [[7, 4, "e"], [6, 5, "e"], [7, 6, "e"], [7, 9, "e"], [6, 10, "e"], [7, 11, "e"], [9, 6, "e"], [10, 7, "e"], [10, 8, "e"], [9, 9, "e"], [8, 4, "b"], [8, 11, "b"]],
  // calm
  [[6, 5, "e"], [7, 5, "e"], [6, 10, "e"], [7, 10, "e"], [9, 7, "m"], [9, 8, "m"], [8, 3, "b"], [8, 4, "b"], [8, 11, "b"], [8, 12, "b"]],
];

// Clothes: tee, hoodie (light green with white strings), overalls
const CLOTHES: ((grid: Grid) => void)[] = [
  (grid) => {
    paint(grid, BODY, "g");
    grid[13][7] = grid[13][8] = "s"; // neckline
  },
  (grid) => {
    paint(grid, BODY, "l");
    for (let c = 4; c < 12; c++) grid[13][c] = "G";
    grid[14][6] = grid[15][6] = grid[14][9] = grid[15][9] = "w";
  },
  (grid) => {
    paint(grid, BODY, "w");
    for (let r = 15; r < 18; r++) for (let c = 4; c < 12; c++) grid[r][c] = "g";
    grid[13][5] = grid[14][5] = grid[13][10] = grid[14][10] = "g";
  },
];

export const SKIN_TONES = ["#ffe0c8", "#d9a27a", "#8d5b3e"];

export const PALETTE: Record<Exclude<Cell, "s" | "">, string> = {
  o: "#1f4a34", // outline (dark green, Game Boy feel)
  e: "#1f4a34",
  w: "#ffffff",
  b: "#ff9f8a", // blush
  m: "#e0705a", // lips
  h: "#4a3226", // hair
  H: "#8a5a40", // hair highlight
  g: "#6cbf5a", // green clothes
  G: "#4f9e40",
  l: "#a8dc8c",
};

function paint(grid: Grid, rows: Rows, fill: Cell): void {
  for (const [row, line] of Object.entries(rows)) {
    [...line].forEach((char, col) => {
      if (char === " ") return;
      // Hair keeps its own two shades; everything else takes the layer color
      grid[Number(row)][col] = char === "h" || char === "H" || char === "s" ? char : fill;
    });
  }
}

/** Clamp anything (e.g. a stale value from the DB) into a valid config. */
export function normalizeAvatar(input: Partial<Record<keyof AvatarConfig, unknown>>): AvatarConfig {
  const pick = (value: unknown) =>
    typeof value === "number" && Number.isInteger(value) && value >= 0 && value < OPTION_COUNT ? value : 0;
  return {
    body: input.body === "m" ? "m" : "f",
    skin: pick(input.skin),
    face: pick(input.face),
    hair: pick(input.hair),
    clothes: pick(input.clothes),
  };
}

/** Builds the grid of hex colors ("" = transparent), row by row. */
export function buildSprite(config: AvatarConfig): string[][] {
  const { body, skin, face, hair, clothes } = normalizeAvatar(config);
  const grid: Grid = Array.from({ length: HEIGHT }, () => Array<Cell>(WIDTH).fill(""));

  paint(grid, HEAD, "s");
  CLOTHES[clothes](grid);
  paint(grid, HAIR[body][hair], "h");
  for (const [row, col, color] of FACES[face]) grid[row][col] = color;

  // Outline: every empty cell touching a filled one becomes dark green
  const filled = (r: number, c: number) => {
    const cell = grid[r]?.[c];
    return cell !== undefined && cell !== "" && cell !== "o";
  };
  for (let r = 0; r < HEIGHT; r++) {
    for (let c = 0; c < WIDTH; c++) {
      if (grid[r][c] === "" && (filled(r - 1, c) || filled(r + 1, c) || filled(r, c - 1) || filled(r, c + 1))) {
        grid[r][c] = "o";
      }
    }
  }

  return grid.map((row) => row.map((cell) => (cell === "" ? "" : cell === "s" ? SKIN_TONES[skin] : PALETTE[cell])));
}
