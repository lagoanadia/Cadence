type Props = {
  children: React.ReactNode;
  className?: string;
};

/**
 * A page: one screen tall, the content scrolls inside it and stops above the
 * tab bar, so the page itself never scrolls past the end.
 */
export function Screen({ children, className = "" }: Props) {
  return (
    <div className="no-scrollbar mx-auto h-[calc(100dvh-5.5rem-env(safe-area-inset-bottom))] w-full max-w-md overflow-y-auto px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6">
      <div className={`flex min-h-full animate-[rise_0.35s_ease-out] flex-col ${className}`}>{children}</div>
    </div>
  );
}

type HeaderProps = {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
};

/** "WEEK 48 · 23-29 NOV" + a big "meals." title, with icon buttons on the right. */
export function PageHeader({ eyebrow, title, children }: HeaderProps) {
  return (
    <header className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <p className="label-mono">{eyebrow}</p>
        <h1 className="title mt-1 text-[40px]">{title}</h1>
      </div>
      {children && <div className="flex shrink-0 gap-2.5 pb-1">{children}</div>}
    </header>
  );
}
