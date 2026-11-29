import type { ComponentProps } from "react";

type Variant = "black" | "outline" | "white";

// Black block = the main action, outlined = secondary, white = quiet
const VARIANTS: Record<Variant, string> = {
  black: "bg-ink text-on-ink active:opacity-85",
  outline: "border-2 border-ink bg-card text-ink active:bg-paper",
  white: "paper text-ink active:opacity-80",
};

type Props = ComponentProps<"button"> & {
  variant?: Variant;
};

export function Button({ variant = "black", className = "", ...props }: Props) {
  return (
    <button
      className={`inline-flex h-[52px] items-center justify-center gap-2 rounded-[3px] px-5 text-[16px] font-semibold transition active:scale-[0.98] disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
