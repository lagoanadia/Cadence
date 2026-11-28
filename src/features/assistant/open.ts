// The voice overlay lives once in the app layout. Any button (the tab bar mic,
// the big mic on Home) opens it by sending this browser event. The call must
// happen inside a click handler: browsers only allow the microphone to start
// right after a user gesture.

export const OPEN_ASSISTANT_EVENT = "cadence:assistant";

export function openAssistant(): void {
  window.dispatchEvent(new Event(OPEN_ASSISTANT_EVENT));
}
