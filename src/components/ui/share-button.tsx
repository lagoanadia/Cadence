"use client";

import { Share } from "lucide-react";

type Props = {
  title: string;
  text: string;
};

/** Opens the phone's share sheet (WhatsApp, Notes…); copies the text where sharing isn't available. */
export function ShareButton({ title, text }: Props) {
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title, text });
      else await navigator.clipboard.writeText(text);
    } catch {
      // The user closed the share sheet: nothing to do
    }
  }
  return (
    <button type="button" onClick={share} aria-label={`Share ${title}`} className="icon-btn flex size-12 items-center justify-center">
      <Share className="size-5" strokeWidth={1.8} />
    </button>
  );
}
