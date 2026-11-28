type Props = {
  children: React.ReactNode;
  className?: string;
};

/**
 * Every page is one big glass card that fills the space between the top of
 * the screen and the tab bar. One screen, one job.
 */
export function Screen({ children, className = "" }: Props) {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-7.5rem)] w-full max-w-md flex-col px-3.5 pt-[max(0.9rem,env(safe-area-inset-top))]">
      <section className={`glass-card flex flex-1 animate-[rise_0.45s_cubic-bezier(0.2,0.8,0.2,1)] flex-col p-5 ${className}`}>
        {children}
      </section>
    </div>
  );
}

type TitleProps = {
  title: string;
  subtitle?: string;
};

/** Two-tone heading: white line + softer second line. */
export function TwoTone({ title, subtitle }: TitleProps) {
  return (
    <h1 className="text-[28px] leading-[1.1] font-semibold tracking-tight">
      {title}
      {subtitle && <span className="block text-ink-soft">{subtitle}</span>}
    </h1>
  );
}
