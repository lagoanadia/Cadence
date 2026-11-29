import { redirect } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { DEFAULT_AVATAR } from "@/features/avatar/figure";
import { auth } from "@/lib/auth";

// Pages in the (auth) group don't have the app's navigation.
// If you're already logged in, there's nothing to do here.
export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const session = await auth();
  if (session?.user) redirect("/home");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-3 px-6 py-[max(1.5rem,env(safe-area-inset-top))]">
      <span className="mx-auto size-[88px] overflow-hidden rounded-full bg-[#e9e5dc]">
        <Avatar config={DEFAULT_AVATAR} label="" className="size-full" />
      </span>
      <h1 className="mt-2 text-center text-[30px] font-bold tracking-tight">Cadence</h1>
      <p className="mb-4 text-center text-soft">Small steps, counted.</p>
      {children}
    </main>
  );
}
