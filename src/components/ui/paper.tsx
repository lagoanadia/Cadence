import type { CSSProperties } from "react";

export type CornerColor = "breakfast" | "snack" | "lunch" | "dinner" | "terracotta" | "fresh" | "pantry" | "dairy" | "other";

const CORNER: Record<CornerColor, string> = {
  breakfast: "var(--c-breakfast)",
  snack: "var(--c-snack)",
  lunch: "var(--c-lunch)",
  dinner: "var(--c-dinner)",
  terracotta: "var(--terracotta)",
  fresh: "var(--c-lunch)",
  pantry: "var(--c-breakfast)",
  dairy: "var(--c-dinner)",
  other: "var(--ink-faint)",
};

type Props = {
  children: React.ReactNode;
  corner?: CornerColor;
  /** Where the strip of tape sits, if any */
  tape?: "top" | "top-left";
  className?: string;
};

/** A white paper card, optionally with a colored corner and a piece of tape. */
export function Paper({ children, corner, tape, className = "" }: Props) {
  return (
    <div className={`paper relative ${className}`}>
      {corner && <Corner color={CORNER[corner]} />}
      {tape && <Tape className={tape === "top" ? "-top-2.5 left-1/2 -translate-x-1/2 -rotate-2" : "-top-2.5 left-4 -rotate-6"} />}
      {children}
    </div>
  );
}

type CornerProps = { color: string };

function Corner({ color }: CornerProps) {
  return <span aria-hidden className="absolute top-0 left-0 size-6" style={{ background: color, clipPath: "polygon(0 0, 100% 0, 0 100%)" } as CSSProperties} />;
}

type TapeProps = { className?: string };

/** A translucent strip of paper tape. */
export function Tape({ className = "" }: TapeProps) {
  return <span aria-hidden className={`absolute z-10 h-5 w-20 bg-[var(--tape)] shadow-[0_1px_2px_rgba(0,0,0,0.06)] ${className}`} />;
}

type StarProps = { className?: string };

/** A shiny silver star sticker, purely decorative. */
export function Star({ className = "" }: StarProps) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className}>
      <defs>
        <linearGradient id="star-silver" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4f4f6" />
          <stop offset="0.45" stopColor="#a9abb3" />
          <stop offset="0.7" stopColor="#e6e7ea" />
          <stop offset="1" stopColor="#7d808a" />
        </linearGradient>
      </defs>
      <path
        d="M24 3l6.2 13.4 14.6 1.7-10.8 10 2.9 14.4L24 35.4 11.1 42.5 14 28.1 3.2 18.1l14.6-1.7z"
        fill="url(#star-silver)"
        stroke="#6f727b"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
