import type { ComponentProps } from "react";

// A plain input that sits inside a card row
export const inputClass = "h-11 w-full bg-transparent text-[16px] text-ink outline-none";

type InputProps = ComponentProps<"input">;

export function Input({ className = "", ...props }: InputProps) {
  return <input className={`${inputClass} ${className}`} {...props} />;
}

type ErrorProps = {
  errors?: string[];
};

export function FieldErrors({ errors }: ErrorProps) {
  if (!errors?.length) return null;
  return <p className="px-4 pt-1.5 text-[13px] text-danger">{errors.join(" ")}</p>;
}

type FormMessageProps = {
  status: "idle" | "success" | "error";
  message?: string;
};

export function FormMessage({ status, message }: FormMessageProps) {
  if (!message || status === "idle") return null;
  return (
    <p role="status" className={`px-4 text-[13px] ${status === "error" ? "text-danger" : "text-soft"}`}>
      {message}
    </p>
  );
}
