import { redirect } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { Tape } from "@/components/ui/paper";
import { DEFAULT_AVATAR } from "@/features/avatar/figure";
import { auth } from "@/lib/auth";

// Pages in the (auth) group don't have the app's navigation.
// If you're already logged in, there's nothing to do here.
export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const session = await auth();
  if (session?.user) redirect("/home");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-[max(1.25rem,env(safe-area-inset-top))]">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="paper relative w-40 rotate-3 p-2.5 pb-3">
          <Tape className="-top-2.5 left-1/2 -translate-x-1/2 -rotate-3" />
          <div className="relative aspect-square overflow-hidden bg-[#ebe6dc]">
            <Avatar config={DEFAULT_AVATAR} label="" className="absolute inset-x-0 bottom-0 h-[92%] w-full" />
          </div>
          <p className="hand mt-1.5 text-[18px] text-ink">day 1</p>
        </div>
        <h1 className="title mt-4 text-[44px]">cadence.</h1>
        <p className="hand -mt-1 text-[22px]">small steps, counted</p>
      </div>
      <div className="mt-8">{children}</div>
    </main>
  );
}
