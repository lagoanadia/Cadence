import { BottomNav } from "@/components/layout/bottom-nav";
import { VoiceOverlay } from "@/features/assistant/voice-overlay";
import { assistantEnabled } from "@/features/assistant/planner";
import { requireUserId } from "@/lib/session";

// Every page inside (app) is private. Each page ALSO checks the session itself,
// because a layout must never be the only security check.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireUserId();
  return (
    <>
      <main className="pb-28">{children}</main>
      <VoiceOverlay enabled={assistantEnabled} />
      <BottomNav />
    </>
  );
}
