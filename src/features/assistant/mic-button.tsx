"use client";

import { Mic } from "lucide-react";
import { openAssistant } from "./open";

/** The floating "tell me" pill on Today: opens the voice overlay. */
export function MicButton() {
  return (
    <button
      type="button"
      onClick={openAssistant}
      className="flex h-[46px] items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-bg shadow-[0_8px_20px_rgba(0,0,0,0.18)] transition active:scale-95"
    >
      <Mic className="size-[18px]" /> Toca y cuéntame
    </button>
  );
}
