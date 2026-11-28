"use client";

import { Mic } from "lucide-react";
import { openAssistant } from "./open";

/** The big mic on Home. Same overlay as the tab bar mic. */
export function MicButton() {
  return (
    <button
      type="button"
      onClick={openAssistant}
      aria-label="Talk to the assistant"
      className="accent-glow flex size-20 shrink-0 items-center justify-center rounded-[34px] transition active:scale-95"
    >
      <Mic className="size-8" strokeWidth={2} />
    </button>
  );
}
