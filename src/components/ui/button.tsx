import type { ComponentProps } from "react";

type Variant = "white" | "dark" | "accent";

// White pill = the main action (like a visionOS button), dark pill = secondary
const VARIANTS: Record<Variant, string> = {
  white: "bg-white text-[#1d2b1b] shadow-[0_8px_24px_rgba(0,0,0,0.18)] active:opacity-85",
  dark: "pill-dark text-ink active:opacity-70",
  accent: "accent-glow active:opacity-85",
};

type Props = ComponentProps<"button"> & {
  variant?: Variant;
};

export function Button({ variant = "white", className = "", ...props }: Props) {
  return (
    <button
      className={`inline-flex h-[52px] items-center justify-center gap-2 rounded-full px-6 text-[17px] font-semibold transition active:scale-[0.98] disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
