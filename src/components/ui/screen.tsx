import { ChevronLeft, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { DragSheet } from "./drag-sheet";

type NavProps = {
  /** A back link: where to and what to call it ("Meals") */
  back?: { href: string; label: string };
  left?: React.ReactNode;
  right?: React.ReactNode;
  center?: React.ReactNode;
};

/** The small bar at the top: back link or a left action, an optional title, right actions. */
export function NavBar({ back, left, right, center }: NavProps) {
  return (
    <div className="relative flex h-11 items-center justify-between text-[16px] text-soft">
      <div className="flex items-center">
        {back ? (
          <Link href={back.href} className="-ml-2 flex items-center">
            <ChevronLeft className="size-7" strokeWidth={2.2} />
            {back.label}
          </Link>
        ) : (
          left
        )}
      </div>
      {center && <div className="absolute left-1/2 -translate-x-1/2 font-semibold text-ink">{center}</div>}
      <div className="flex items-center gap-4">{right}</div>
    </div>
  );
}

type Props = {
  children: React.ReactNode;
  /** The page icon shown above the title, like a Notion page */
  icon?: LucideIcon;
  title?: string;
  subtitle?: string;
  nav?: NavProps;
  className?: string;
};

/**
 * A page: nav bar, large title, then the content. It is exactly one screen
 * tall above the tab bar; only the content area scrolls, and only if needed.
 */
export function Screen({ children, icon: Icon, title, subtitle, nav, className = "" }: Props) {
  return (
    <div className="mx-auto flex h-[calc(100dvh-83px)] w-full max-w-md flex-col px-4 pt-[max(0.5rem,env(safe-area-inset-top))] lg:h-dvh lg:max-w-3xl lg:px-12 lg:pt-10">
      <NavBar {...nav} />
      {Icon && <Icon className="mt-1 mb-2 size-11 text-soft" strokeWidth={1.4} />}
      {title && <h1 className="large-title">{title}</h1>}
      {subtitle && <p className="mt-0.5 text-[15px] text-soft">{subtitle}</p>}
      <div className={`no-scrollbar mt-3 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-4 ${className}`}>{children}</div>
    </div>
  );
}

type SheetProps = {
  children: React.ReactNode;
  nav: NavProps;
  /** Where dragging the sheet down goes (same as its Close link). */
  closeHref: string;
  className?: string;
};

/** A page that looks like an iOS sheet sliding up (add meal, meal details). */
export function SheetScreen({ children, nav, closeHref, className = "" }: SheetProps) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/35 pt-[max(3rem,calc(env(safe-area-inset-top)+0.75rem))] lg:items-center lg:justify-center lg:p-8">
      <DragSheet closeHref={closeHref} className="mx-auto flex w-full max-w-md flex-1 animate-[sheet-up_0.3s_ease-out] flex-col overflow-hidden rounded-t-[10px] bg-bg px-4 lg:max-h-[85vh] lg:max-w-lg lg:rounded-[10px] lg:px-6 lg:shadow-2xl">
        <NavBar {...nav} />
        <div className={`no-scrollbar flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] ${className}`}>{children}</div>
      </DragSheet>
    </div>
  );
}
