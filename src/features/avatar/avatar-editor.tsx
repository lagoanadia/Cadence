"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { saveAvatarAction } from "@/features/tracking/actions";
import { type AvatarConfig, OPTION_COUNT, SKIN_TONES } from "./sprite";

type Props = {
  initial: AvatarConfig;
};

type Part = "face" | "hair" | "clothes";
const PARTS: { key: Part; label: string }[] = [
  { key: "face", label: "Face" },
  { key: "hair", label: "Hair" },
  { key: "clothes", label: "Clothes" },
];

const options = Array.from({ length: OPTION_COUNT }, (_, i) => i);

/** Pick body, skin, face, hair and clothes. Each option shows the real avatar with that change. */
export function AvatarEditor({ initial }: Props) {
  const router = useRouter();
  const [config, setConfig] = useState(initial);
  const [pending, startTransition] = useTransition();
  const selected = "outline-[3px] outline-offset-2 outline-[var(--accent)]";

  function save() {
    startTransition(async () => {
      await saveAvatarAction(config);
      router.push("/home");
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex justify-center">
        <Avatar config={config} className="w-[150px] drop-shadow-[0_14px_20px_rgba(20,40,20,0.35)]" />
      </div>

      <div className="pill-dark flex p-1" role="radiogroup" aria-label="Body">
        {(["f", "m"] as const).map((body) => (
          <button
            key={body}
            type="button"
            role="radio"
            aria-checked={config.body === body}
            onClick={() => setConfig({ ...config, body })}
            className={`flex-1 rounded-full py-2.5 text-[15px] font-semibold ${config.body === body ? "bg-white text-ink shadow-[0_2px_10px_rgba(0,0,0,0.08)]" : "text-ink-soft"}`}
          >
            {body === "f" ? "Female" : "Male"}
          </button>
        ))}
      </div>

      <Row label="Skin">
        {SKIN_TONES.map((tone, i) => (
          <button
            key={tone}
            type="button"
            aria-label={`Skin tone ${i + 1}`}
            aria-pressed={config.skin === i}
            onClick={() => setConfig({ ...config, skin: i })}
            style={{ background: tone }}
            className={`h-14 rounded-[18px] ${config.skin === i ? selected : ""}`}
          />
        ))}
      </Row>

      {PARTS.map((part) => (
        <Row key={part.key} label={part.label}>
          {options.map((i) => (
            <button
              key={i}
              type="button"
              aria-label={`${part.label} ${i + 1}`}
              aria-pressed={config[part.key] === i}
              onClick={() => setConfig({ ...config, [part.key]: i })}
              className={`tile flex items-center justify-center p-1.5 ${config[part.key] === i ? selected : ""}`}
            >
              <Avatar config={{ ...config, [part.key]: i }} className="w-full max-w-[64px]" label="" />
            </button>
          ))}
        </Row>
      ))}

      <Button type="button" onClick={save} disabled={pending} className="mt-auto">
        {pending ? "Saving…" : "Save"}
      </Button>
    </div>
  );
}

type RowProps = {
  label: string;
  children: React.ReactNode;
};

function Row({ label, children }: RowProps) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-16 text-[14px] text-ink-soft">{label}</span>
      <div className="grid flex-1 grid-cols-3 gap-2.5">{children}</div>
    </div>
  );
}
