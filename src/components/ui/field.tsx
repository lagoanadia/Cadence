import type { ComponentProps } from "react";

// Inputs are dark translucent pills that sit inside the glass card
export const inputClass =
  "h-[48px] w-full rounded-full border border-black/10 bg-white/60 px-5 text-[16px] text-ink outline-none focus:border-black/10";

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
    <p role="status" className={`rounded-2xl px-4 py-2.5 text-[15px] ${status === "error" ? "bg-red-50 text-danger" : "bg-white/60 text-accent"}`}>
      {message}
    </p>
  );
}
