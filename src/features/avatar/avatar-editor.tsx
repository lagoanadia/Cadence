"use client";

import { Check, Glasses, Shirt, Shuffle, Smile, Sparkles, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ComponentType, useState, useTransition } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { saveAvatarAction } from "@/features/tracking/actions";
import { AVATAR_OPTIONS, type AvatarConfig, type AvatarPart, randomAvatar } from "./figure";

type Props = {
  initial: AvatarConfig;
};

// How each part is shown: color swatches, head close-ups, or the full figure
type Kind = "color" | "head" | "full";
type Section = { part: AvatarPart; title: string; kind: Kind; names?: string[] };
type Tab = { label: string; Icon: ComponentType<{ className?: string }>; sections: Section[] };

const TABS: Tab[] = [
  {
    label: "Body",
    Icon: User,
    sections: [
      { part: "body", title: "Body", kind: "head", names: ["Female", "Male"] },
      { part: "skin", title: "Skin tone", kind: "color" },
    ],
  },
  {
    label: "Hair",
    Icon: Sparkles,
    sections: [
      { part: "hairStyle", title: "Hair", kind: "head" },
      { part: "hairColor", title: "Hair color", kind: "color" },
    ],
  },
  {
    label: "Face",
    Icon: Smile,
    sections: [
      { part: "eyes", title: "Eyes", kind: "head" },
      { part: "glasses", title: "Glasses", kind: "head" },
    ],
  },
  {
    label: "Clothes",
    Icon: Shirt,
    sections: [
      { part: "top", title: "Top", kind: "color" },
      { part: "bottomStyle", title: "Bottom", kind: "full" },
      { part: "bottom", title: "Bottom color", kind: "color" },
      { part: "shoes", title: "Shoes", kind: "color" },
    ],
  },
  { label: "Extras", Icon: Glasses, sections: [{ part: "accessory", title: "Accessories", kind: "full", names: ["None", "Bag"] }] },
];

/**
 * Avatar editor, laid out like a game character creator: the figure on a
 * pedestal, icon tabs, and big option cards with a check on the chosen one.
 * Every thumbnail is the REAL avatar with that one option changed.
 */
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
      {/* Figure on a pedestal */}
      <div className="relative flex h-[34%] min-h-[180px] shrink-0 items-end justify-center">
        <div className="absolute bottom-0 h-7 w-44 rounded-[50%] bg-gradient-to-b from-white to-[#e8ece5] shadow-[0_8px_20px_rgba(40,70,30,0.12)]" />
        <Avatar config={config} className="relative h-full w-auto pb-3" />
      </div>

      {/* Icon tabs */}
      <div className="no-scrollbar -mx-2 mt-5 flex shrink-0 gap-1.5 overflow-x-auto px-2" role="tablist">
        {TABS.map((t, i) => (
          <button
            key={t.label}
            type="button"
            role="tab"
            aria-selected={tab === i}
            onClick={() => setTab(i)}
            className={`flex min-w-[60px] flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[12px] font-semibold transition ${
              tab === i ? "bg-accent-soft text-[#2f7a22]" : "text-ink-soft"
            }`}
          >
            <t.Icon className="size-5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Option sections */}
      <div className="no-scrollbar mt-4 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-0.5 pt-0.5">
        {TABS[tab].sections.map((section) => (
          <section key={section.part}>
            <h2 className="mb-2.5 text-[15px] font-semibold">{section.title}</h2>
            <div className={section.kind === "color" ? "flex flex-wrap gap-3 px-1 py-1" : "grid grid-cols-3 gap-2.5"}>
              {AVATAR_OPTIONS[section.part].map((option, i) => {
                const selected = config[section.part] === i;
                const choose = () => setConfig({ ...config, [section.part]: i });
                const name = section.names?.[i] ?? String(option);
                if (section.kind === "color") {
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-label={`${section.title} ${i + 1}`}
                      aria-pressed={selected}
                      onClick={choose}
                      style={{ background: option }}
                      className={`size-11 rounded-full border border-black/10 transition ${selected ? "ring-[3px] ring-[var(--accent)] ring-offset-2" : ""}`}
                    />
                  );
                }
                return (
                  <button
                    key={option}
                    type="button"
                    aria-label={`${section.title}: ${name}`}
                    aria-pressed={selected}
                    onClick={choose}
                    className={`tile relative flex aspect-square items-center justify-center overflow-hidden transition ${selected ? "ring-[3px] ring-[var(--accent)]" : ""}`}
                  >
                    <Avatar config={{ ...config, [section.part]: i }} label="" crop={section.kind === "head" ? "head" : "full"} className="h-[88%] w-auto" />
                    {selected && (
                      <span className="accent-glow absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full">
                        <Check className="size-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-4 flex shrink-0 gap-2">
        <Button type="button" variant="dark" onClick={() => setConfig(randomAvatar())} aria-label="Random avatar">
          <Shuffle className="size-5" /> Randomize
        </Button>
        <Button type="button" onClick={save} disabled={pending} className="flex-1">
          <Check className="size-5" /> {pending ? "Saving…" : "Done"}
        </Button>
      </div>
    </div>
  );
}
