"use client";

import { Activity, Home, Scale, Utensils } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Tape } from "@/components/ui/paper";

const TABS = [
  { href: "/home", label: "home", Icon: Home },
  { href: "/food", label: "meals", Icon: Utensils },
  { href: "/weight", label: "weight", Icon: Scale },
  { href: "/move", label: "move", Icon: Activity },
];

/** A strip of white paper at the bottom, taped on; the active tab is a black block. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="paper fixed bottom-[max(0.9rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex w-[calc(100%-2.5rem)] max-w-[408px] -translate-x-1/2 gap-1 p-1.5">
      <Tape className="-top-2.5 left-3 -rotate-6" />
      {TABS.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-1 rounded-[2px] py-2 text-[12px] ${active ? "bg-ink text-on-ink" : "text-ink-soft"}`}
          >
            <Icon className="size-5" strokeWidth={1.8} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
