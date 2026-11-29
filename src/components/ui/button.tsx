import type { ComponentProps } from "react";

type Variant = "primary" | "gray" | "plain";

// Filled blue = the main action; gray = secondary (iOS style)
const VARIANTS: Record<Variant, string> = {
  primary: "bg-tint text-white active:opacity-85",
  gray: "bg-fill text-tint active:opacity-80",
  plain: "text-tint active:opacity-60",
};

type Props = ComponentProps<"button"> & {
  variant?: Variant;
};

export function Button({ variant = "primary", className = "", ...props }: Props) {
  return (
    <button
      className={`inline-flex h-[50px] items-center justify-center gap-2 rounded-[12px] px-5 text-[17px] font-semibold transition disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
