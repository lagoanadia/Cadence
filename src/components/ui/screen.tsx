type Props = {
  children: React.ReactNode;
  className?: string;
};

/**
 * Every page is one big glass card that fills the space between the top of
 * the screen and the tab bar. One screen, one job. The card has a fixed
 * height, so long lists scroll INSIDE it instead of sliding under the tab bar.
 */
export function Screen({ children, className = "" }: Props) {
  return (
    <div className="mx-auto flex h-[calc(100dvh-6.75rem-env(safe-area-inset-bottom))] w-full max-w-md flex-col px-3.5 pt-[max(0.9rem,env(safe-area-inset-top))]">
      <section className={`glass-card flex min-h-0 flex-1 overflow-y-auto no-scrollbar animate-[rise_0.45s_cubic-bezier(0.2,0.8,0.2,1)] flex-col px-6 pt-6 pb-7 ${className}`}>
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
