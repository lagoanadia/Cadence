"use client";

import { Barcode, ChevronLeft, Minus, Plus, ScanText } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ChangeEvent, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldErrors, FormMessage, inputClass } from "@/components/ui/field";
import { Paper } from "@/components/ui/paper";
import { normalize } from "@/features/assistant/plan";
import { barcodeSupported, readBarcode, resizeImage } from "@/lib/resize-image";
import { useActionForm } from "@/lib/use-action-form";
import { logMealAction } from "../actions";
import { kcalForPortion, MEAL_SLOTS, type MealSlotKey, SLOT_LABELS, slotForHour } from "../kcal";
import { estimateFood } from "../estimate";
import { lookupBarcode, readLabel, type ScanResult } from "../scan";

const noSubscribe = () => () => {};

type Food = { id: string; name: string; kcalPer100g: number };
type Member = { id: string; name: string; isMe: boolean };

type Props = {
  foods: Food[];
  members: Member[];
  date: string;
  today: string;
  /** In simple mode nothing about kcal is shown or asked. */
  showKcal: boolean;
};

/**
 * Log or plan one food. The big number is the live kcal estimate.
 * kcal per 100 g × grams; the food is remembered, so next time it's one tap.
 * Few controls on purpose: the meal is guessed from the time (tap to change).
 */
export function AddFoodForm({ foods, members, date, today, showKcal }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [per100, setPer100] = useState("");
  const [grams, setGrams] = useState(150);
  const [slot, setSlot] = useState<MealSlotKey>(() => slotForHour(new Date().getHours()));
  const partner = members.find((m) => !m.isMe);
  const me = members.find((m) => m.isMe)?.id ?? "";
  const [forUserId, setForUserId] = useState(me);
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [ingredients, setIngredients] = useState("");
  // Something for a future day, or cooked for your partner, is a PLAN: it
  // shows a "log" button and only counts once it's eaten
  const planned = date > today || forUserId !== me;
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

  // AI estimate: a moment after you stop typing an unknown food, ask for its
  // kcal per 100 g and a normal portion. Your own edits always win.
  const [estimating, startEstimate] = useTransition();
  const [estimated, setEstimated] = useState(false);
  const estimateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const per100Edited = useRef(false);
  const latestName = useRef("");

  function scheduleEstimate(value: string) {
    latestName.current = value;
    if (estimateTimer.current) clearTimeout(estimateTimer.current);
    if (!showKcal || per100Edited.current || value.trim().length < 3) return;
    estimateTimer.current = setTimeout(() => {
      startEstimate(async () => {
        const result = await estimateFood(value);
        // Ignore answers for a name the user has already changed
        if (result.status !== "ok" || latestName.current !== value || per100Edited.current) return;
        setPer100(String(result.kcalPer100g));
        setGrams(result.portionGrams);
        setEstimated(true);
      });
    }, 700);
  }
  const kcal = per100 ? kcalForPortion(Number(per100), grams) : 0;

  function applyScan(result: ScanResult) {
    if (result.status === "error") {
      setScanMessage(result.message);
      return;
    }
    setScanMessage(null);
    setName((current) => current || result.name);
    setPer100(String(result.kcalPer100g));
    // A real label beats an AI guess
    per100Edited.current = true;
    setEstimated(false);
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

  const back = date === today ? "/food" : `/food?date=${date}`;

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="slot" value={slot} />
      {showKcal ? (
        <>
          <input type="hidden" name="grams" value={grams} />
          <input type="hidden" name="kcalPer100g" value={per100} />
        </>
      ) : (
        // Simple mode: the meal is just ticked off, no calories are counted
        <input type="hidden" name="kcal" value="0" />
      )}
      <input type="hidden" name="eaten" value={planned ? "false" : "true"} />
      <input type="hidden" name="forUserId" value={forUserId} />
      <input type="hidden" name="ingredients" value={ingredients} />

      <div className="flex items-center justify-between">
        <Link href={back} aria-label="Back to meals" className="icon-btn flex size-12 items-center justify-center">
          <ChevronLeft className="size-5" />
        </Link>
        <input ref={barcodeInput} type="file" accept="image/*" capture="environment" hidden onChange={onBarcodePhoto} />
        <input ref={labelInput} type="file" accept="image/*" capture="environment" hidden onChange={onLabelPhoto} />
        <button
          type="button"
          onClick={() => (canScanBarcode ? barcodeInput : labelInput).current?.click()}
          disabled={scanning}
          aria-label={canScanBarcode ? "Scan barcode" : "Photo of the nutrition label"}
          className="icon-btn flex size-12 items-center justify-center disabled:opacity-50"
        >
          {canScanBarcode ? <Barcode className="size-5" /> : <ScanText className="size-5" />}
        </button>
      </div>
      <h1 className="title mt-5 text-[40px]">{planned ? "plan a meal." : "add a meal."}</h1>

      <input
        name="name"
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          const match = foods.find((f) => normalize(f.name) === normalize(event.target.value));
          if (match) {
            setPer100(String(match.kcalPer100g));
            setEstimated(false);
          } else {
            scheduleEstimate(event.target.value);
          }
        }}
        placeholder="what did you eat?"
        aria-label="Food name"
        autoComplete="off"
        className={`${inputClass} mt-5`}
      />
      <FieldErrors errors={errors.name} />
      {matches.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 px-1">
          {matches.map((food) => (
            <button
              key={food.id}
              type="button"
              onClick={() => {
                setName(food.name);
                setPer100(String(food.kcalPer100g));
              }}
              className="font-mono text-[13px] text-ink-soft underline underline-offset-4"
            >
              {food.name}
            </button>
          ))}
        </div>
      )}

      {showKcal && (
      <Paper corner="terracotta" className="mt-5 flex flex-col items-center px-5 py-6 text-center">
        <p className="title text-[64px] tabular" aria-live="polite">
          {kcal}
        </p>
        <p className="font-mono text-[13px] text-ink-soft">kcal</p>
        <div className="mt-5 flex items-center gap-4">
          <button type="button" onClick={() => setGrams((g) => Math.max(10, g - 10))} aria-label="10 grams less" className="flex size-11 items-center justify-center border-2 border-ink">
            <Minus className="size-4" />
          </button>
          <label className="flex items-baseline gap-1">
            <input
              value={grams}
              onChange={(event) => setGrams(Math.min(5000, Number(event.target.value.replace(/\D/g, "")) || 0))}
              inputMode="numeric"
              aria-label="Grams"
              className="w-[84px] bg-transparent text-center text-[30px] font-semibold tabular outline-none"
            />
            <span className="font-mono text-[14px] text-ink-soft">g</span>
          </label>
          <button type="button" onClick={() => setGrams((g) => Math.min(5000, g + 10))} aria-label="10 grams more" className="flex size-11 items-center justify-center border-2 border-ink">
            <Plus className="size-4" />
          </button>
        </div>
        {known ? (
          <p className="mt-3 font-mono text-[13px] text-ink-soft">{known.kcalPer100g} kcal per 100 g</p>
        ) : (
          <label className="mt-3 flex items-center gap-2 font-mono text-[13px] text-ink-soft">
            <input
              value={per100}
              onChange={(event) => {
                per100Edited.current = true;
                setEstimated(false);
                setPer100(event.target.value.replace(/\D/g, ""));
              }}
              inputMode="numeric"
              placeholder="?"
              aria-label="kcal per 100 g"
              className="w-14 border-b-2 border-ink bg-transparent py-1 text-center text-[15px] text-ink outline-none"
            />
            kcal per 100 g
            {estimating ? <span className="hand text-[17px]">estimating…</span> : estimated && <span className="hand text-[17px]">AI estimate</span>}
          </label>
        )}
        <FieldErrors errors={errors.kcal} />
      </Paper>
      )}

      <div className="mt-4 flex items-center gap-2">
        <button type="button" onClick={nextSlot} aria-label={`Meal: ${SLOT_LABELS[slot]}. Tap to change`} className="paper flex-1 px-4 py-3 text-left">
          <span className="label-mono block">meal</span>
          <span className="text-[16px] font-semibold">{SLOT_LABELS[slot].toLowerCase()} ↻</span>
        </button>
        <label className="paper flex-1 px-4 py-3">
          <span className="label-mono block">time</span>
          <input type="time" value={time} onChange={(event) => setTime(event.target.value)} name="time" className="w-full bg-transparent text-[16px] font-semibold outline-none" />
        </label>
        {partner && (
          <button
            type="button"
            aria-pressed={forUserId === partner.id}
            onClick={() => setForUserId(forUserId === partner.id ? me : partner.id)}
            className="paper flex-1 px-4 py-3 text-left"
          >
            <span className="label-mono block">for</span>
            <span className="text-[16px] font-semibold">{forUserId === partner.id ? partner.name.toLowerCase() : "me"}</span>
          </button>
        )}
      </div>

      <label className="paper mt-4 block px-4 py-3">
        <span className="label-mono block">ingredients · optional, one per line</span>
        <textarea
          value={ingredients}
          onChange={(event) => setIngredients(event.target.value)}
          rows={3}
          placeholder={"quinoa 80 g\nchickpeas 1 can"}
          className="mt-1 w-full resize-none bg-transparent font-mono text-[14px] outline-none"
        />
      </label>

      {scanMessage && <p className="mt-3 text-[14px] text-danger">{scanMessage}</p>}
      <div className="mt-3">
        <FormMessage status={state.status} message={state.status === "error" ? state.message : undefined} />
      </div>

      <Button type="submit" disabled={pending || scanning} className="mt-auto w-full">
        {scanning ? "reading…" : pending ? "saving…" : planned ? "plan it" : "log it"}
      </Button>
    </form>
  );
}
