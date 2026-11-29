"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

type Props = {
  children: React.ReactNode;
  /** Where to go when the sheet is dragged down (same place as Cancel/Close). */
  closeHref: string;
  className?: string;
};

/**
 * The sheet panel with a working grab bar: drag the top of the sheet down and
 * it follows your finger; let go far enough and it closes. Only the top strip
 * is draggable, so scrolling the content inside still works normally.
 */
export function DragSheet({ children, closeHref, className = "" }: Props) {
  const router = useRouter();
  const start = useRef<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);

  function onPointerDown(event: React.PointerEvent) {
    start.current = event.clientY;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function onPointerMove(event: React.PointerEvent) {
    if (start.current === null) return;
    setOffset(Math.max(0, event.clientY - start.current)); // only downwards
  }
  function onPointerUp() {
    start.current = null;
    setDragging(false);
    if (offset > 120) router.push(closeHref);
    else setOffset(0); // not far enough: spring back
  }

  return (
    <div
      className={className}
      style={{ transform: offset ? `translateY(${offset}px)` : undefined, transition: dragging ? "none" : "transform 0.2s ease-out" }}
    >
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="-mx-4 flex h-6 shrink-0 cursor-grab touch-none justify-center pt-1.5 lg:hidden"
        aria-hidden="true"
      >
        <div className="h-[5px] w-9 rounded-full bg-faint" />
      </div>
      {children}
    </div>
  );
}
