"use client";

import { Footprints, Home, Mic, Scale, Utensils } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { openAssistant } from "@/features/assistant/open";

const TABS = [
  { href: "/home", label: "Home", Icon: Home },
  { href: "/food", label: "Food", Icon: Utensils },
  { href: "/weight", label: "Weight", Icon: Scale },
  { href: "/move", label: "Move", Icon: Footprints },
];

/** Floating glass capsule: 4 tabs with the voice button in the middle. */
export function BottomNav() {
  const pathname = usePathname();
  const tab = (item: (typeof TABS)[number]) => {
    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        className={`flex h-12 w-14 items-center justify-center rounded-full transition ${active ? "bg-accent-soft text-[#2f7a22]" : "text-ink-soft"}`}
      >
        <item.Icon className="size-[22px]" strokeWidth={2} />
      </Link>
    );
  };

  return (
    <nav className="glass-card fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full! px-2 py-2">
      {TABS.slice(0, 2).map(tab)}
      <button
        type="button"
        onClick={openAssistant}
        aria-label="Talk to the assistant"
        className="accent-glow mx-1 flex size-14 -translate-y-3 items-center justify-center rounded-full transition active:scale-95"
      >
        <Mic className="size-6" strokeWidth={2.2} />
      </button>
      {TABS.slice(2).map(tab)}
    </nav>
  );
}
