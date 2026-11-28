import type { ComponentProps } from "react";

type Variant = "white" | "dark" | "accent";

// Green pill = the main action, soft pill = secondary
const VARIANTS: Record<Variant, string> = {
  white: "accent-glow active:opacity-85",
  dark: "pill-dark text-ink active:opacity-70",
  accent: "accent-glow active:opacity-85",
};

type Props = ComponentProps<"button"> & {
  variant?: Variant;
};

export function Button({ variant = "white", className = "", ...props }: Props) {
  return (
    <button
      className={`inline-flex h-[48px] items-center justify-center gap-2 rounded-full px-6 text-[16px] font-semibold transition active:scale-[0.98] disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
