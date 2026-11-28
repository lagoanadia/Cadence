import { redirect } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { DEFAULT_AVATAR } from "@/features/avatar/sprite";
import { auth } from "@/lib/auth";

// Pages in the (auth) group don't have the app's navigation.
// If you're already logged in, there's nothing to do here.
export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const session = await auth();
  if (session?.user) redirect("/home");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-3.5 py-[max(0.9rem,env(safe-area-inset-top))]">
      <section className="glass-card flex flex-1 flex-col justify-center gap-6 p-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <Avatar config={{ ...DEFAULT_AVATAR, hair: 1 }} className="w-[110px] drop-shadow-[0_14px_20px_rgba(20,40,20,0.35)]" label="" />
          <h1 className="text-[34px] leading-none font-semibold tracking-tight">Cadence</h1>
          <p className="-mt-2 text-[15px] text-ink-soft">Small steps, counted.</p>
        </div>
        {children}
      </section>
    </main>
  );
}
