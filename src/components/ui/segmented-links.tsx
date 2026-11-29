import Link from "next/link";

type Item = { href: string; label: string; active: boolean };

type Props = {
  items: Item[];
};

/** Two boxed tabs: the active one is solid black ("simple tracker | kcal goal"). */
export function SegmentedLinks({ items }: Props) {
  return (
    <nav className="flex w-full border-2 border-ink bg-card">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={`flex-1 py-3 text-center text-[15px] font-semibold ${item.active ? "bg-ink text-on-ink" : "text-ink"}`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
