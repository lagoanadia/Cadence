import Link from "next/link";

type Item = { href: string; label: string; active: boolean };

type Props = {
  items: Item[];
};

/** Two or three tabs that are real links (each tab is its own page). */
export function SegmentedLinks({ items }: Props) {
  return (
    <nav className="pill-dark flex flex-1 p-1">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={`flex-1 rounded-full py-2.5 text-center text-[15px] font-semibold transition ${
            item.active ? "bg-white text-[#1d2b1b] shadow-sm" : "text-ink-soft"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
