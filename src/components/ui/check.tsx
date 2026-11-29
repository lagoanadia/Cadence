import { Check } from "lucide-react";

type Props = {
  done: boolean;
  className?: string;
};

/** The green outlined tick (done) or a dashed empty circle (not yet). */
export function CheckMark({ done, className = "" }: Props) {
  return (
    <span
      className={`flex size-9 items-center justify-center rounded-full border-2 ${done ? "border-check text-check" : "border-dashed border-ink-faint text-transparent"} ${className}`}
    >
      <Check className="size-4.5" strokeWidth={2.5} />
    </span>
  );
}
