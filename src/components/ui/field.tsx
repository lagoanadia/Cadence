import type { ComponentProps } from "react";

// Inputs are dark translucent pills that sit inside the glass card
export const inputClass =
  "h-[52px] w-full rounded-full border border-white/25 bg-white/5 px-5 text-[17px] text-ink outline-none focus:border-white/60";

type InputProps = ComponentProps<"input">;

export function Input({ className = "", ...props }: InputProps) {
  return <input className={`${inputClass} ${className}`} {...props} />;
}

type ErrorProps = {
  errors?: string[];
};

export function FieldErrors({ errors }: ErrorProps) {
  if (!errors?.length) return null;
  return <p className="px-2 pt-1 text-[13px] text-danger">{errors.join(" ")}</p>;
}

type FormMessageProps = {
  status: "idle" | "success" | "error";
  message?: string;
};

export function FormMessage({ status, message }: FormMessageProps) {
  if (!message || status === "idle") return null;
  return (
    <p role="status" className={`rounded-2xl px-4 py-2.5 text-[15px] ${status === "error" ? "bg-black/25 text-danger" : "bg-black/20 text-accent"}`}>
      {message}
    </p>
  );
}
