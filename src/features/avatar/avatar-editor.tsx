"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AvatarFace } from "@/components/ui/avatar-face";
import { NavBar } from "@/components/ui/screen";
import { saveAvatarAction } from "@/features/tracking/actions";
import { type Avatar, BG_COLORS, BROWS, CLOTH_COLORS, EXTRAS, EYES, GLASSES, HAIR_COLORS, HAIRS, MOUTHS, OUTFITS, SKINS } from "./drawn";

type Props = {
  name: string;
  initial: Avatar;
};

type Tab = "Face" | "Hair" | "Clothes" | "Extras" | "Background";
const TABS: Tab[] = ["Face", "Hair", "Clothes", "Extras", "Background"];
// Thumbnails zoom into what each row changes.
const FACE = "44 42 112 112";
const HEAD = "14 18 172 172";
const BODY = "30 90 140 140";

/** The same avatar editor as Synaptic: tabs of options, each shown on your own avatar. */
export function AvatarEditor({ name, initial }: Props) {
  const [avatar, setAvatar] = useState(initial);
  const [tab, setTab] = useState<Tab>("Face");
  const [dirty, setDirty] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const set = (patch: Partial<Avatar>) => {
    setAvatar((a) => ({ ...a, ...patch }));
    setDirty(true);
  };
  const save = () =>
    startTransition(async () => {
      await saveAvatarAction(avatar);
      setDirty(false);
      router.refresh();
    });

  const options = <K extends keyof Avatar>(key: K, values: readonly Avatar[K][], view: string, size = 62) => (
    <div className="flex flex-wrap gap-2">
      {values.map((v) => {
        const on = avatar[key] === v;
        const label = key === "star" ? (v ? "With star" : "Without star") : String(v);
        return (
          <button
            key={String(v)}
            type="button"
            onClick={() => set({ [key]: v } as Partial<Avatar>)}
            aria-pressed={on}
            aria-label={label}
            title={label}
            className={`rounded-full p-0.5 transition-shadow ${on ? "shadow-[0_0_0_2.5px_var(--ink)]" : "shadow-[0_0_0_1px_var(--line)]"}`}
          >
            <AvatarFace
              avatar={{ ...avatar, ...(key === "eyes" || key === "brows" ? { glasses: "ninguna" } : {}), [key]: v }}
              size={size}
              uid={`${String(key)}${String(v)}`}
              view={view}
              plain={key !== "star" && key !== "bg"}
            />
          </button>
        );
      })}
    </div>
  );
  const swatches = (key: "skin" | "hairColor" | "cloth" | "bg", colors: readonly string[], big = false) => (
    <div className="flex flex-wrap gap-2.5">
      {colors.map((c, i) => (
        <button
          key={c}
          type="button"
          onClick={() => set({ [key]: i })}
          aria-pressed={avatar[key] === i}
          aria-label={`Color ${i + 1}`}
          className={`${big ? "size-11" : "size-9"} rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,.12)] ${avatar[key] === i ? "outline-[2.5px] outline-offset-[3px] outline-ink outline-solid" : ""}`}
          style={{ background: c }}
        />
      ))}
    </div>
  );
  const row = (label: string, body: React.ReactNode) => (
    <div className="flex flex-col gap-2">
      <span className="text-[12px] font-semibold tracking-wide text-soft uppercase">{label}</span>
      {body}
    </div>
  );

  return (
    <>
      <NavBar back={{ href: "/home", label: "Today" }} />
      <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pb-6 lg:flex-row lg:items-start lg:gap-14">
        <div className="flex flex-col items-center gap-2 lg:w-[280px] lg:shrink-0">
          <AvatarFace avatar={avatar} size={240} uid="big" />
          <b className="mt-2 text-xl">{name}</b>
          <button type="button" disabled={pending || !dirty} onClick={save} className="mt-3 rounded-lg bg-ink px-5 py-2 font-medium text-bg disabled:opacity-50">
            {pending ? "Saving…" : dirty ? "Save" : "Saved"}
          </button>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <div className="no-scrollbar flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-[10px] bg-fill p-[3px] text-[14px]" role="tablist">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`shrink-0 rounded-lg px-3.5 py-1.5 ${tab === t ? "bg-bg font-medium text-ink shadow-sm" : "text-soft"}`}
              >
                {t}
              </button>
            ))}
          </div>
          {tab === "Face" && (
            <>
              {row("Skin", swatches("skin", SKINS))}
              {row("Eyes", options("eyes", EYES, FACE))}
              {row("Brows", options("brows", BROWS, FACE))}
              {row("Mouth", options("mouth", MOUTHS, FACE))}
            </>
          )}
          {tab === "Hair" && (
            <>
              {row("Style", options("hair", HAIRS, HEAD, 70))}
              {row("Color", swatches("hairColor", HAIR_COLORS))}
            </>
          )}
          {tab === "Clothes" && (
            <>
              {row("Outfit", options("outfit", OUTFITS, BODY, 76))}
              {row("Color", swatches("cloth", CLOTH_COLORS))}
            </>
          )}
          {tab === "Extras" && (
            <>
              {row("Glasses", options("glasses", GLASSES, FACE, 70))}
              {row("Other", options("extra", EXTRAS, HEAD, 70))}
            </>
          )}
          {tab === "Background" && (
            <>
              {row("Color", swatches("bg", BG_COLORS, true))}
              {row("Star", options("star", [false, true], "0 0 200 200", 70))}
            </>
          )}
        </div>
      </div>
    </>
  );
}
