"use client";

import { Activity, Footprints, Mic, Settings, Sun, Utensils } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { openAssistant } from "@/features/assistant/open";

const ITEMS = [
  { href: "/home", label: "Hoy", Icon: Sun },
  { href: "/food", label: "Comidas", Icon: Utensils },
  { href: "/weight", label: "Peso", Icon: Activity },
  { href: "/move", label: "Movimiento", Icon: Footprints },
  { href: "/settings", label: "Ajustes", Icon: Settings },
];

/** Desktop only: a Notion-like sidebar replaces the bottom tab bar. */
export function SideNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col gap-1 border-r border-line bg-fill/60 px-3 py-5 lg:flex">
      <Link href="/home" className="mb-4 flex items-center gap-2.5 px-2 text-[15px] font-semibold">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static logo */}
        <img src="/icons/icon-192-v3.png" alt="" className="size-6 rounded-[6px]" />
        Cadence
      </Link>
      {ITEMS.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex h-8 items-center gap-2.5 rounded-[6px] px-2 text-[14px] ${active ? "bg-line font-medium text-ink" : "text-soft hover:bg-line/60"}`}
          >
            <Icon className="size-[18px]" strokeWidth={1.8} />
            {label}
          </Link>
        );
      })}
      <button type="button" onClick={openAssistant} className="mt-auto flex h-10 items-center justify-center gap-2 rounded-[6px] bg-tint text-[14px] font-medium text-white">
        <Mic className="size-[18px]" /> Cuéntame
      </button>
    </nav>
  );
}
