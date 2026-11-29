import { Check, ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";

// Small building blocks for the iOS + Notion look. All server-safe (no hooks).

export const TAG_COLORS = ["gray", "orange", "yellow", "green", "blue", "purple", "red", "pink"] as const;
export type TagColor = (typeof TAG_COLORS)[number];

/** Strong versions of the tag colors, for little dots and lines in charts and calendars. */
export const DOT: Record<TagColor, string> = {
  gray: "#4fa58c",
  orange: "#e07a5f",
  yellow: "#b8a47a",
  green: "#7a9a4a",
  blue: "#4a86b8",
  purple: "#9a6fbf",
  red: "#d0584a",
  pink: "#c25b8b",
};

const tagStyle = (color: TagColor) => ({ background: `var(--t-${color})`, color: `var(--t-${color}-i)` });

type TagProps = {
  color: TagColor;
  children: React.ReactNode;
  className?: string;
};

/** A Notion-style soft colored label ("Lunch", "Planned"). */
export function Tag({ color, children, className = "" }: TagProps) {
  return (
    <span className={`inline-flex h-[22px] items-center rounded-[4px] px-[7px] text-[13px] font-medium whitespace-nowrap ${className}`} style={tagStyle(color)}>
      {children}
    </span>
  );
}

type IconTileProps = {
  Icon: LucideIcon;
  color: TagColor;
  size?: "sm" | "lg";
};

/** The rounded square icon at the start of a row (like iOS Settings, in Notion colors). */
export function IconTile({ Icon, color, size = "sm" }: IconTileProps) {
  return (
    // Notion style: just the icon in its color, no box behind it (boxes looked muddy in dark mode)
    <span className={`flex shrink-0 items-center justify-center ${size === "lg" ? "size-12" : "size-6"}`} style={{ color: DOT[color] }}>
      <Icon className={size === "lg" ? "size-8" : "size-[18px]"} strokeWidth={1.8} />
    </span>
  );
}

type CardProps = {
  children: React.ReactNode;
  className?: string;
};

export function Card({ children, className = "" }: CardProps) {
  return <div className={`card ${className}`}>{children}</div>;
}

type SectionProps = {
  label?: string;
  footer?: string;
  children: React.ReactNode;
  className?: string;
};

/** A grouped section: small uppercase label, the card, an optional grey footnote. */
export function Section({ label, footer, children, className = "" }: SectionProps) {
  return (
    <section className={className}>
      {label && <h2 className="section-label">{label}</h2>}
      <div className="card">{children}</div>
      {footer && <p className="px-4 pt-1.5 text-[13px] text-soft">{footer}</p>}
    </section>
  );
}

type RowProps = {
  children: React.ReactNode;
  /** Draws the separator line above this row (every row but the first). */
  divider?: boolean;
  /** "icon" = the line starts after an icon tile; "full" = it starts at the left padding. */
  inset?: "icon" | "full";
  href?: string;
  chevron?: boolean;
  className?: string;
};

/** One line in a card. With `href` the whole row is a link. */
export function Row({ children, divider = false, inset = "icon", href, chevron = false, className = "" }: RowProps) {
  const classes = `row ${divider ? (inset === "icon" ? "hairline" : "hairline-full") : ""} ${className}`;
  const content = (
    <>
      {children}
      {chevron && <ChevronRight className="size-4 shrink-0 text-faint" strokeWidth={2.5} />}
    </>
  );
  return href ? (
    <Link href={href} className={classes}>
      {content}
    </Link>
  ) : (
    <div className={classes}>{content}</div>
  );
}

type BoxProps = {
  checked: boolean;
};

/** A Notion checkbox (blue with a tick when checked). Visual only: wrap it in a button. */
export function CheckBox({ checked }: BoxProps) {
  return (
    <span
      className={`flex size-5 shrink-0 items-center justify-center rounded-[5px] border-[1.5px] ${checked ? "border-tint bg-tint text-white" : "border-faint"}`}
    >
      {checked && <Check className="size-3.5" strokeWidth={3} />}
    </span>
  );
}

type SegmentItem = { href: string; label: string; active: boolean };

type SegmentedProps = {
  items: SegmentItem[];
  className?: string;
};

/** Notion view tabs: plain text, the active one underlined in ink. */
export function SegmentedLinks({ items, className = "" }: SegmentedProps) {
  return (
    <nav className={`flex gap-4 border-b border-line ${className}`}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={`-mb-px border-b-2 pb-2 text-[14px] font-medium ${item.active ? "border-ink text-ink" : "border-transparent text-soft"}`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

type StatProps = {
  value: string;
  label: string;
};

/** One number in a row of stats (separated by hairlines). */
export function Stat({ value, label }: StatProps) {
  return (
    <div className="min-w-0 flex-1 px-3.5 py-2.5">
      <p className="truncate text-[22px] font-semibold tabular">{value}</p>
      <p className="truncate text-[12px] text-soft">{label}</p>
    </div>
  );
}
