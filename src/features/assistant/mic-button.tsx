"use client";

import { Mic } from "lucide-react";
import { openAssistant } from "./open";

/** The big black mic on Home: opens the voice overlay. */
export function MicButton() {
  return (
    <button
      type="button"
      onClick={openAssistant}
      aria-label="Talk to the assistant"
      className="flex size-20 shrink-0 items-center justify-center rounded-full bg-ink text-on-ink shadow-[0_10px_24px_-8px_rgba(0,0,0,0.5)] transition active:scale-95"
    >
      <Mic className="size-7" strokeWidth={2} />
    </button>
  );
}
