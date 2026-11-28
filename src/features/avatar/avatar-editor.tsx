"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { saveAvatarAction } from "@/features/tracking/actions";
import { Shuffle } from "lucide-react";
import { AVATAR_OPTIONS, type AvatarConfig, type AvatarPart, randomAvatar } from "./figure";

type Props = {
  initial: AvatarConfig;
};

// Parts whose options are colors get round swatches; the rest get little
// previews of the avatar itself with that option applied.
const COLOR_PARTS = new Set<AvatarPart>(["skin", "hairColor", "top", "bottom", "shoes"]);

const TABS: { label: string; rows: { part: AvatarPart; label: string }[] }[] = [
  { label: "Body", rows: [{ part: "body", label: "Body" }, { part: "skin", label: "Skin" }] },
  { label: "Hair", rows: [{ part: "hairStyle", label: "Style" }, { part: "hairColor", label: "Color" }] },
  { label: "Face", rows: [{ part: "eyes", label: "Eyes" }, { part: "glasses", label: "Glasses" }] },
  {
    label: "Outfit",
    rows: [
      { part: "top", label: "Top" },
      { part: "bottomStyle", label: "Bottom" },
      { part: "bottom", label: "Color" },
      { part: "shoes", label: "Shoes" },
      { part: "accessory", label: "Extra" },
    ],
  },
];

/** Big live preview on top, one tab per group of options below. */
export function AvatarEditor({ initial }: Props) {
  const router = useRouter();
  const [config, setConfig] = useState(initial);
  const [tab, setTab] = useState(0);
  const [pending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      await saveAvatarAction(config);
      router.push("/home");
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 items-center justify-center py-2">
        <Avatar config={config} className="h-full max-h-[300px] w-auto drop-shadow-[0_16px_24px_rgba(40,70,30,0.18)]" />
      </div>

      <div className="pill-dark flex shrink-0 p-1" role="tablist">
        {TABS.map((t, i) => (
          <button
            key={t.label}
            type="button"
            role="tab"
            aria-selected={tab === i}
            onClick={() => setTab(i)}
            className={`flex-1 rounded-full py-2.5 text-[15px] font-semibold ${tab === i ? "bg-white text-ink shadow-[0_2px_10px_rgba(0,0,0,0.08)]" : "text-ink-soft"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-5 flex shrink-0 flex-col gap-4">
        {TABS[tab].rows.map(({ part, label }) => (
          <div key={part} className="flex items-center gap-3">
            <span className="w-16 shrink-0 text-[14px] text-ink-soft">{label}</span>
            <div className="no-scrollbar -mx-1 flex flex-1 gap-2.5 overflow-x-auto px-1.5 py-1.5">
              {AVATAR_OPTIONS[part].map((option, i) => {
                const selected = config[part] === i;
                const ring = selected ? "ring-[3px] ring-[var(--accent)] ring-offset-2" : "";
                return COLOR_PARTS.has(part) ? (
                  <button
                    key={option}
                    type="button"
                    aria-label={`${label} ${i + 1}`}
                    aria-pressed={selected}
                    onClick={() => setConfig({ ...config, [part]: i })}
                    style={{ background: option }}
                    className={`size-10 shrink-0 rounded-full border border-black/10 ${ring}`}
                  />
                ) : (
                  <button
                    key={option}
                    type="button"
                    aria-label={`${label}: ${option}`}
                    aria-pressed={selected}
                    onClick={() => setConfig({ ...config, [part]: i })}
                    className={`tile flex h-16 w-14 shrink-0 items-start justify-center overflow-hidden pt-1 ${ring}`}
                  >
                    {/* Zoomed preview: the head for face/hair, the whole figure for clothes */}
                    <Avatar
                      config={{ ...config, [part]: i }}
                      label=""
                      className={part === "bottomStyle" || part === "accessory" || part === "body" ? "h-14 w-auto" : "h-[118px] w-auto"}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex shrink-0 gap-2">
        <Button type="button" variant="dark" onClick={() => setConfig(randomAvatar())} aria-label="Random avatar" className="px-5">
          <Shuffle className="size-5" />
        </Button>
        <Button type="button" onClick={save} disabled={pending} className="flex-1">
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
    </div>
  );
}
