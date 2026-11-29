import type { ComponentProps } from "react";

// Plain white fields with a thin border, like a form on paper
export const inputClass =
  "h-[52px] w-full rounded-[3px] border border-line bg-card px-4 text-[16px] text-ink outline-none focus:border-ink";

type InputProps = ComponentProps<"input">;

export function Input({ className = "", ...props }: InputProps) {
  return <input className={`${inputClass} ${className}`} {...props} />;
}

type ErrorProps = {
  errors?: string[];
};

export function FieldErrors({ errors }: ErrorProps) {
  if (!errors?.length) return null;
  return <p className="px-1 pt-1 text-[13px] text-danger">{errors.join(" ")}</p>;
}

type FormMessageProps = {
  status: "idle" | "success" | "error";
  message?: string;
};

export function FormMessage({ status, message }: FormMessageProps) {
  if (!message || status === "idle") return null;
  return (
    <p role="status" className={`paper px-4 py-2.5 text-[15px] ${status === "error" ? "text-danger" : "text-check"}`}>
      {message}
    </p>
  );
}
