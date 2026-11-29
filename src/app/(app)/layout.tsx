import { BottomNav } from "@/components/layout/bottom-nav";
import { SideNav } from "@/components/layout/side-nav";
import { VoiceOverlay } from "@/features/assistant/voice-overlay";
import { assistantEnabled } from "@/features/assistant/planner";
import { requireUserId } from "@/lib/session";

// Every page inside (app) is private. Each page ALSO checks the session itself,
// because a layout must never be the only security check.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireUserId();
  return (
    <>
      {/* Exactly one screen tall: the page itself never scrolls, only the content inside the card */}
      <SideNav />
      <main className="h-dvh overflow-hidden lg:pl-60">{children}</main>
      <VoiceOverlay enabled={assistantEnabled} />
      <BottomNav />
    </>
  );
}
