"use client";

import { ArrowUp, Check, Mic, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { applyAssistantAction, type ProposedAction, planAssistantAction } from "./actions";
import type { ActionResult } from "./execute";
import { OPEN_ASSISTANT_EVENT } from "./open";

// ── Voice input with the browser's built-in speech recognition ──
// TypeScript doesn't ship types for it (it's still prefixed in some browsers),
// so we describe just the parts we use.
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((event: RecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};
type RecognitionConstructor = new () => Recognition;

function getRecognition(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

type Phase =
  | { name: "input" }
  | { name: "review"; reply: string; proposals: (ProposedAction & { selected: boolean })[] }
  | { name: "done"; results: ActionResult[] };

type Props = {
  enabled: boolean;
};

/**
 * Full-screen "talk to me" card. Opened from any mic button. You speak (or
 * type), the assistant proposes what to log, you untick anything wrong and
 * confirm. Nothing is saved before that.
 */
export function VoiceOverlay({ enabled }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>({ name: "input" });
  const [pending, startTransition] = useTransition();
  const recognition = useRef<Recognition | null>(null);

  function startListening() {
    const Recognition = getRecognition();
    if (!Recognition) {
      setError("Voice isn't supported in this browser. You can type instead.");
      return;
    }
    const rec = new Recognition();
    rec.lang = navigator.language || "es-ES";
    rec.continuous = true;
    rec.interimResults = true; // show words while you speak
    rec.onresult = (event) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }
      if (finalText) setText((current) => `${current} ${finalText}`.trim());
      setInterim(interimText);
    };
    rec.onend = () => {
      setListening(false);
      setInterim("");
    };
    rec.onerror = () => setError("I couldn't hear you. Check the microphone permission.");
    recognition.current = rec;
    setError(null);
    setListening(true);
    rec.start();
  }

  function stopListening() {
    recognition.current?.stop();
  }

  // Opening must start the mic in the SAME click, so we listen for the event
  // and start immediately (not in a later effect, which browsers may block).
  // The ref always points at the latest function, so the listener never goes stale.
  const startRef = useRef(startListening);
  useEffect(() => {
    startRef.current = startListening;
  });
  useEffect(() => {
    function handleOpen() {
      setOpen(true);
      setPhase({ name: "input" });
      setText("");
      setError(null);
      if (enabled) startRef.current();
    }
    window.addEventListener(OPEN_ASSISTANT_EVENT, handleOpen);
    return () => {
      window.removeEventListener(OPEN_ASSISTANT_EVENT, handleOpen);
      recognition.current?.stop();
    };
  }, [enabled]);

  function close() {
    stopListening();
    setOpen(false);
  }

  function submit() {
    stopListening();
    const message = `${text} ${interim}`.trim();
    setError(null);
    startTransition(async () => {
      const result = await planAssistantAction(message);
      if (result.status === "error") {
        setError(result.message);
        return;
      }
      setPhase({ name: "review", reply: result.reply, proposals: result.proposals.map((p) => ({ ...p, selected: true })) });
    });
  }

  function apply(proposals: (ProposedAction & { selected: boolean })[]) {
    const chosen = proposals.filter((p) => p.selected).map((p) => p.action);
    startTransition(async () => {
      const results = await applyAssistantAction(chosen);
      setPhase({ name: "done", results });
      setText("");
    });
  }

  if (!open) return null;
  const shown = interim ? `${text} ${interim}`.trim() : text;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Assistant"
      className="fixed inset-0 z-50 flex flex-col bg-paper/80 px-3.5 pt-[max(0.9rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md"
    >
      <section className="paper relative mx-auto flex w-full max-w-md flex-1 animate-[rise_0.35s_ease-out] flex-col p-5">
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="icon-btn absolute top-4 right-4 flex size-11 items-center justify-center"
        >
          <X className="size-5" />
        </button>

        {!enabled && (
          <div className="m-auto max-w-[260px] text-center text-ink-soft">The assistant isn&apos;t set up yet (missing API key).</div>
        )}

        {enabled && phase.name === "input" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
            <p className="text-[15px] text-ink-soft">{pending ? "Thinking…" : listening ? "Listening…" : "Tap the mic or type"}</p>
            <textarea
              value={shown}
              onChange={(event) => setText(event.target.value)}
              rows={4}
              maxLength={2000}
              aria-label="What did you do?"
              placeholder="“I walked 40 minutes and had a chicken salad for lunch”"
              className="hand w-full resize-none bg-transparent text-center text-[30px] leading-tight text-ink outline-none placeholder:text-ink-faint"
            />
            <button
              type="button"
              onClick={listening ? stopListening : startListening}
              aria-pressed={listening}
              aria-label={listening ? "Stop listening" : "Start listening"}
              className={`flex size-20 items-center justify-center rounded-full bg-ink text-on-ink transition active:scale-95 ${listening ? "animate-[pulse-ring_1.4s_ease-out_infinite]" : ""}`}
            >
              <Mic className="size-8" strokeWidth={2} />
            </button>
          </div>
        )}

        {phase.name === "review" && (
          <div className="flex flex-1 flex-col justify-center gap-5">
            <p className="hand text-center text-[28px] leading-tight">{phase.reply}</p>
            {phase.proposals.length === 0 ? (
              <p className="text-center text-ink-soft">I didn&apos;t find anything to log. Try “I had eggs for breakfast”.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {phase.proposals.map((proposal, index) => (
                  <li key={index}>
                    <button
                      type="button"
                      aria-pressed={proposal.selected}
                      onClick={() =>
                        setPhase({
                          ...phase,
                          proposals: phase.proposals.map((p, i) => (i === index ? { ...p, selected: !p.selected } : p)),
                        })
                      }
                      className={`flex w-full items-center gap-3 border-b border-dashed border-line px-1 py-3.5 text-left text-[16px] transition ${proposal.selected ? "" : "opacity-45"}`}
                    >
                      <span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${proposal.selected ? "border-2 border-check text-check" : "border-2 border-dashed border-ink-faint"}`}>
                        {proposal.selected && <Check className="size-4" strokeWidth={3} />}
                      </span>
                      {proposal.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {phase.name === "done" && (
          <div className="flex flex-1 flex-col justify-center gap-3">
            {phase.results.map((result, index) => (
              <p key={index} className="flex items-start gap-3 border-b border-dashed border-line px-1 py-3.5 text-[16px]">
                {result.ok ? <Check className="mt-0.5 size-5 shrink-0 text-check" /> : <X className="mt-0.5 size-5 shrink-0 text-danger" />}
                <span>
                  {result.label}
                  {result.error && <span className="text-danger"> · {result.error}</span>}
                </span>
              </p>
            ))}
          </div>
        )}

        {error && <p className="mb-3 rounded-2xl bg-red-50 px-4 py-2.5 text-center text-[15px] text-danger">{error}</p>}

        {enabled && phase.name === "input" && (
          <Button type="button" onClick={submit} disabled={pending || !shown}>
            <ArrowUp className="size-5" /> {pending ? "Thinking…" : "Done"}
          </Button>
        )}
        {phase.name === "review" && (
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setPhase({ name: "input" })} disabled={pending}>
              Edit
            </Button>
            {phase.proposals.some((p) => p.selected) && (
              <Button type="button" className="flex-1" onClick={() => apply(phase.proposals)} disabled={pending}>
                {pending ? "Saving…" : "Log it"}
              </Button>
            )}
          </div>
        )}
        {phase.name === "done" && (
          <Button type="button" onClick={close}>
            Done
          </Button>
        )}
      </section>
    </div>
  );
}
