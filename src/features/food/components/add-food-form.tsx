"use client";

import { Barcode, Minus, Plus, ScanText } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ChangeEvent, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldErrors, FormMessage, inputClass } from "@/components/ui/field";
import { normalize } from "@/features/assistant/plan";
import { barcodeSupported, readBarcode, resizeImage } from "@/lib/resize-image";
import { useActionForm } from "@/lib/use-action-form";
import { logMealAction } from "../actions";
import { kcalForPortion, MEAL_SLOTS, type MealSlotKey, SLOT_LABELS, slotForHour } from "../kcal";
import { lookupBarcode, readLabel, type ScanResult } from "../scan";

const noSubscribe = () => () => {};

type Food = { id: string; name: string; kcalPer100g: number };
type Member = { id: string; name: string; isMe: boolean };

type Props = {
  foods: Food[];
  members: Member[];
  date: string;
  today: string;
};

/**
 * Log or plan one food. The big number is the live kcal estimate.
 * kcal per 100 g × grams; the food is remembered, so next time it's one tap.
 * Few controls on purpose: the meal is guessed from the time (tap to change).
 */
export function AddFoodForm({ foods, members, date, today }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [per100, setPer100] = useState("");
  const [grams, setGrams] = useState(150);
  const [slot, setSlot] = useState<MealSlotKey>(() => slotForHour(new Date().getHours()));
  // A future day is a plan; today or earlier is something eaten
  const planned = date > today;
  const partner = members.find((m) => !m.isMe);
  const [forUserId, setForUserId] = useState(members.find((m) => m.isMe)?.id ?? "");
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [scanning, startScan] = useTransition();
  const barcodeInput = useRef<HTMLInputElement>(null);
  // The server can't know the phone's features: render without the barcode
  // button there, then show it in the browser if supported (no hydration mismatch)
  const canScanBarcode = useSyncExternalStore(noSubscribe, barcodeSupported, () => false);
  const labelInput = useRef<HTMLInputElement>(null);

  const { state, pending, onSubmit, errors } = useActionForm(logMealAction, () => router.push(date === today ? "/food" : `/food?date=${date}`));

  // Matching foods from the household's list, so each food exists only once
  const matches = useMemo(() => {
    const wanted = normalize(name);
    if (!wanted) return [];
    return foods.filter((f) => normalize(f.name).includes(wanted) && normalize(f.name) !== wanted).slice(0, 3);
  }, [name, foods]);

  const known = foods.find((f) => normalize(f.name) === normalize(name));
  const kcal = per100 ? kcalForPortion(Number(per100), grams) : 0;

  function applyScan(result: ScanResult) {
    if (result.status === "error") {
      setScanMessage(result.message);
      return;
    }
    setScanMessage(null);
    setName((current) => current || result.name);
    setPer100(String(result.kcalPer100g));
  }

  function onBarcodePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    startScan(async () => {
      const code = await readBarcode(file);
      if (!code) {
        setScanMessage("I couldn't find a barcode in that photo.");
        return;
      }
      applyScan(await lookupBarcode(code));
    });
  }

  function onLabelPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    startScan(async () => {
      const formData = new FormData();
      formData.set("photo", await resizeImage(file));
      applyScan(await readLabel(formData));
    });
  }

  function nextSlot() {
    setSlot((current) => MEAL_SLOTS[(MEAL_SLOTS.indexOf(current) + 1) % MEAL_SLOTS.length]);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="slot" value={slot} />
      <input type="hidden" name="grams" value={grams} />
      <input type="hidden" name="kcalPer100g" value={per100} />
      <input type="hidden" name="eaten" value={planned ? "false" : "true"} />
      <input type="hidden" name="forUserId" value={forUserId} />

      <div className="flex gap-2">
        <input
          name="name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            const match = foods.find((f) => normalize(f.name) === normalize(event.target.value));
            if (match) setPer100(String(match.kcalPer100g));
          }}
          placeholder="What food?"
          aria-label="Food name"
          autoComplete="off"
          className={inputClass}
        />
        <input ref={barcodeInput} type="file" accept="image/*" capture="environment" hidden onChange={onBarcodePhoto} />
        <input ref={labelInput} type="file" accept="image/*" capture="environment" hidden onChange={onLabelPhoto} />
        <button
          type="button"
          onClick={() => (canScanBarcode ? barcodeInput : labelInput).current?.click()}
          disabled={scanning}
          aria-label={canScanBarcode ? "Scan barcode" : "Photo of the nutrition label"}
          className="pill-dark flex size-12 shrink-0 items-center justify-center disabled:opacity-50"
        >
          {canScanBarcode ? <Barcode className="size-5" /> : <ScanText className="size-5" />}
        </button>
      </div>
      <FieldErrors errors={errors.name} />
      {matches.length > 0 && (
        <div className="mt-2 flex gap-2">
          {matches.map((food) => (
            <button
              key={food.id}
              type="button"
              onClick={() => {
                setName(food.name);
                setPer100(String(food.kcalPer100g));
              }}
              className="text-[15px] text-ink-soft underline-offset-4 hover:underline"
            >
              {food.name}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
        <p className="hero-number text-[76px]" aria-live="polite">
          {kcal}
        </p>
        <p className="mt-3 text-[15px] font-medium text-ink-soft">kcal</p>

        <div className="mt-10 flex items-center gap-5">
          <button type="button" onClick={() => setGrams((g) => Math.max(10, g - 10))} aria-label="10 grams less" className="flex size-12 items-center justify-center rounded-full border border-black/10">
            <Minus className="size-5" />
          </button>
          <label className="flex items-baseline gap-1">
            <input
              value={grams}
              onChange={(event) => setGrams(Math.min(5000, Number(event.target.value.replace(/\D/g, "")) || 0))}
              inputMode="numeric"
              aria-label="Grams"
              className="hero-number w-[96px] bg-transparent text-center text-[34px] outline-none"
            />
            <span className="text-[17px] text-ink-soft">g</span>
          </label>
          <button type="button" onClick={() => setGrams((g) => Math.min(5000, g + 10))} aria-label="10 grams more" className="flex size-12 items-center justify-center rounded-full border border-black/10">
            <Plus className="size-5" />
          </button>
        </div>

        {known ? (
          <p className="mt-4 text-[15px] text-ink-soft">{known.kcalPer100g} kcal per 100 g</p>
        ) : (
          <label className="mt-4 flex items-center gap-2 text-[15px] text-ink-soft">
            <input
              value={per100}
              onChange={(event) => setPer100(event.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              placeholder="?"
              aria-label="kcal per 100 g"
              className="w-16 border-b border-black/10 bg-transparent py-1 text-center text-ink outline-none"
            />
            kcal per 100 g
          </label>
        )}
        <FieldErrors errors={errors.kcal} />
      </div>

      {scanMessage && <p className="mb-3 text-center text-[14px] text-danger">{scanMessage}</p>}
      <FormMessage status={state.status} message={state.status === "error" ? state.message : undefined} />

      <div className="mt-3 flex items-center justify-center gap-5 text-[15px]">
        <button type="button" onClick={nextSlot} aria-label={`Meal: ${SLOT_LABELS[slot]}. Tap to change`} className="font-semibold">
          {SLOT_LABELS[slot]} <span className="text-ink-soft">↻</span>
        </button>
        {partner && (
          <button
            type="button"
            aria-pressed={forUserId === partner.id}
            onClick={() => setForUserId(forUserId === partner.id ? (members.find((m) => m.isMe)?.id ?? "") : partner.id)}
            className={forUserId === partner.id ? "font-semibold" : "text-ink-soft"}
          >
            {forUserId === partner.id ? `For ${partner.name}` : `For me`}
          </button>
        )}
      </div>

      <Button type="submit" disabled={pending || scanning} className="mt-4 w-full">
        {scanning ? "Reading…" : pending ? "Saving…" : planned ? "Plan it" : "Log it"}
      </Button>
    </form>
  );
}
