import type { ComponentProps } from "react";

type Variant = "primary" | "gray" | "plain";

// Filled blue = the main action; outlined = secondary (Notion style)
const VARIANTS: Record<Variant, string> = {
  primary: "bg-tint text-white active:opacity-85",
  gray: "border border-line bg-bg text-ink active:bg-fill",
  plain: "text-tint active:opacity-60",
};

type Props = ComponentProps<"button"> & {
  variant?: Variant;
};

export function Button({ variant = "primary", className = "", ...props }: Props) {
  return (
    <button
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-[6px] px-4 text-[15px] font-medium transition disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
