"use client";

import { Activity, Footprints, Sun, Utensils } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/home", label: "Today", Icon: Sun },
  { href: "/food", label: "Meals", Icon: Utensils },
  { href: "/weight", label: "Weight", Icon: Activity },
  { href: "/move", label: "Move", Icon: Footprints },
];

/** The iOS tab bar: translucent, hairline on top, the active tab in the tint color. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t-[0.5px] border-line bg-[var(--bar)] backdrop-blur-xl">
      <div className="mx-auto flex h-[83px] max-w-md justify-around pt-[7px] pb-[env(safe-area-inset-bottom)]">
        {TABS.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`) || (href === "/home" && pathname.startsWith("/settings"));
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex w-[70px] flex-col items-center gap-[3px] text-[10px] font-medium ${active ? "text-tint" : "text-soft"}`}
            >
              <Icon className="size-[25px]" strokeWidth={1.8} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
