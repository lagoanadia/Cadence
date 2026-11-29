"use client";

import { Shuffle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { NavBar } from "@/components/ui/screen";
import { saveAvatarAction } from "@/features/tracking/actions";
import { AVATAR_OPTIONS, type AvatarConfig, type AvatarPart, randomAvatar } from "./figure";

type Props = {
  initial: AvatarConfig;
};

// Parts whose options are colors get round swatches; the rest get small
// previews of your avatar with that one option changed.
type Section = { part: AvatarPart; title: string; kind: "color" | "preview"; names?: string[] };
const TABS: { label: string; sections: Section[] }[] = [
  {
    label: "Hair",
    sections: [
      { part: "hairStyle", title: "Style", kind: "preview" },
      { part: "hairColor", title: "Color", kind: "color" },
    ],
  },
  {
    label: "Face",
    sections: [
      { part: "eyes", title: "Eyes", kind: "preview" },
      { part: "glasses", title: "Glasses", kind: "preview" },
    ],
  },
  {
    label: "Skin",
    sections: [
      { part: "skin", title: "Skin tone", kind: "color" },
      { part: "body", title: "Lashes", kind: "preview", names: ["With", "Without"] },
    ],
  },
  { label: "Clothes", sections: [{ part: "top", title: "Top", kind: "color" }] },
];

/** Big preview, iOS segmented tabs, and every option shown on your own avatar. */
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
      <NavBar
        left={
          <button type="button" onClick={() => router.back()}>
            Cancel
          </button>
        }
        right={
          <button type="button" onClick={save} disabled={pending} className="font-semibold disabled:opacity-40">
            {pending ? "Saving…" : "Done"}
          </button>
        }
      />
      <div className="flex justify-center py-2">
        <span className="size-[150px] overflow-hidden rounded-full bg-[#e9e5dc]">
          <Avatar config={config} className="size-full" />
        </span>
      </div>

      <div className="mt-3 flex rounded-[9px] bg-fill p-[2px] text-[13px] font-semibold" role="tablist">
        {TABS.map((t, i) => (
          <button
            key={t.label}
            type="button"
            role="tab"
            aria-selected={tab === i}
            onClick={() => setTab(i)}
            className={`flex-1 rounded-[7px] py-1.5 ${tab === i ? "bg-card shadow-[0_2px_6px_rgba(0,0,0,0.08)]" : ""}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="no-scrollbar mt-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
        {TABS[tab].sections.map((section) => (
          <section key={section.part}>
            <h2 className="section-label">{section.title}</h2>
            <div className={section.kind === "color" ? "flex flex-wrap gap-3 px-2 py-1" : "grid grid-cols-5 gap-2"}>
              {AVATAR_OPTIONS[section.part].map((option, i) => {
                const selected = config[section.part] === i;
                const choose = () => setConfig({ ...config, [section.part]: i });
                const name = section.names?.[i] ?? String(option);
                return section.kind === "color" ? (
                  <button
                    key={option}
                    type="button"
                    aria-label={`${section.title} ${i + 1}`}
                    aria-pressed={selected}
                    onClick={choose}
                    style={{ background: option }}
                    className={`size-9 rounded-full ${selected ? "ring-2 ring-tint ring-offset-2 ring-offset-bg" : ""}`}
                  />
                ) : (
                  <button
                    key={option}
                    type="button"
                    aria-label={`${section.title}: ${name}`}
                    aria-pressed={selected}
                    onClick={choose}
                    className={`card aspect-square bg-[#e9e5dc] ${selected ? "ring-2 ring-tint" : ""}`}
                  >
                    <Avatar config={{ ...config, [section.part]: i }} label="" className="size-full" />
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <Button type="button" variant="gray" onClick={() => setConfig(randomAvatar())} aria-label="Random avatar" className="mt-3 mb-4 w-full">
        <Shuffle className="size-5" /> Randomize
      </Button>
    </div>
  );
}
