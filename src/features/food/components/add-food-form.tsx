"use client";

import { Barcode, Clock, Hash, Minus, Plus, Scale, ScanText, Sparkles, Tag as TagIcon, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ChangeEvent, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { FieldErrors, FormMessage } from "@/components/ui/field";
import { IconTile, Tag } from "@/components/ui/ios";
import { NavBar } from "@/components/ui/screen";
import { SLOT_COLOR } from "./meal-icon";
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
  /** Open in "Plan" (e.g. from a future day); you can still switch to Done. */
  startPlanned: boolean;
  /** Opened from an empty cell of the week table: that cell's meal. */
  initialSlot?: MealSlotKey;
};

/**
 * Log or plan one food. The big number is the live kcal estimate.
 * kcal per 100 g × grams; the food is remembered, so next time it's one tap.
 * Few controls on purpose: the meal is guessed from the time (tap to change).
 */
export function AddFoodForm({ foods, members, date, today, showKcal, startPlanned, initialSlot }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [per100, setPer100] = useState("");
  const [grams, setGrams] = useState(150);
  const [slot, setSlot] = useState<MealSlotKey>(() => initialSlot ?? slotForHour(new Date().getHours()));
  const partner = members.find((m) => !m.isMe);
  const me = members.find((m) => m.isMe)?.id ?? "";
  const [forUserId, setForUserId] = useState(me);
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [ingredients, setIngredients] = useState("");
  // Done = eaten already. Plan = for later (like planned movement): it shows a
  // "Planned" tag and only counts once ticked. Meals for your partner are always plans.
  const [planChoice, setPlanChoice] = useState(startPlanned);
  const planned = planChoice || forUserId !== me;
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
    <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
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
      <input ref={barcodeInput} type="file" accept="image/*" capture="environment" hidden onChange={onBarcodePhoto} />
      <input ref={labelInput} type="file" accept="image/*" capture="environment" hidden onChange={onLabelPhoto} />

      <NavBar
        left={<Link href={back}>Cancel</Link>}
        center={planned ? "Plan meal" : "Add meal"}
        right={
          <button type="submit" disabled={pending || scanning} className="font-semibold disabled:opacity-40">
            {pending ? "Saving…" : planned ? "Plan" : "Add"}
          </button>
        }
      />

      <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pt-2 pb-6">
        <div className="flex rounded-[9px] bg-fill p-[2px] text-[13px] font-semibold">
          {[false, true].map((option) => (
            <button
              key={String(option)}
              type="button"
              aria-pressed={planned === option}
              disabled={forUserId !== me}
              onClick={() => setPlanChoice(option)}
              className={`flex-1 rounded-[7px] py-1.5 ${planned === option ? "bg-card shadow-[0_2px_6px_rgba(0,0,0,0.08)]" : ""}`}
            >
              {option ? "Plan for later" : "Done"}
            </button>
          ))}
        </div>
        <div>
          <div className="card row">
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
              placeholder="What did you eat?"
              aria-label="Food name"
              autoComplete="off"
              autoFocus
              className="h-11 min-w-0 flex-1 bg-transparent font-medium outline-none"
            />
            <button
              type="button"
              onClick={() => (canScanBarcode ? barcodeInput : labelInput).current?.click()}
              disabled={scanning}
              aria-label={canScanBarcode ? "Scan barcode" : "Photo of the nutrition label"}
              className="text-tint disabled:opacity-40"
            >
              {canScanBarcode ? <Barcode className="size-5" /> : <ScanText className="size-5" />}
            </button>
          </div>
          <FieldErrors errors={errors.name} />
          {matches.length > 0 && (
            <div className="flex flex-wrap gap-1.5 px-1 pt-2">
              {matches.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => {
                    setName(food.name);
                    setPer100(String(food.kcalPer100g));
                  }}
                >
                  <Tag color="gray">{food.name}</Tag>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <button type="button" onClick={nextSlot} className="row w-full" aria-label={`Meal: ${SLOT_LABELS[slot]}. Tap to change`}>
            <IconTile Icon={TagIcon} color="orange" />
            <span className="flex-1 text-left">Meal</span>
            <Tag color={SLOT_COLOR[slot]}>{SLOT_LABELS[slot]}</Tag>
          </button>
          <label className="row hairline">
            <IconTile Icon={Clock} color="blue" />
            <span className="flex-1">Time</span>
            <input type="time" name="time" value={time} onChange={(event) => setTime(event.target.value)} className="bg-transparent text-right text-soft outline-none" />
          </label>
          {partner && (
            <div className="row hairline">
              <IconTile Icon={User} color="purple" />
              <span className="flex-1">For</span>
              <div className="flex w-[140px] rounded-[9px] bg-fill p-[2px] text-[13px] font-semibold">
                {[
                  { id: me, label: "Me" },
                  { id: partner.id, label: partner.name },
                ].map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={forUserId === option.id}
                    onClick={() => setForUserId(option.id)}
                    className={`flex-1 truncate rounded-[7px] py-1.5 ${forUserId === option.id ? "bg-card shadow-[0_2px_6px_rgba(0,0,0,0.08)]" : ""}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {showKcal && (
          <section>
            <h2 className="section-label">Kcal</h2>
            <div className="card">
              <div className="row">
                <IconTile Icon={Sparkles} color="yellow" />
                <span className="flex-1">{estimating ? "Estimating…" : estimated ? "Estimated by AI" : "Total"}</span>
                <span className="font-semibold tabular" aria-live="polite">
                  {kcal} kcal
                </span>
              </div>
              <div className="row hairline">
                <IconTile Icon={Scale} color="gray" />
                <span className="flex-1">Portion</span>
                <button type="button" onClick={() => setGrams((g) => Math.max(10, g - 10))} aria-label="10 grams less" className="text-tint">
                  <Minus className="size-5" />
                </button>
                <input
                  value={grams}
                  onChange={(event) => setGrams(Math.min(5000, Number(event.target.value.replace(/\D/g, "")) || 0))}
                  inputMode="numeric"
                  aria-label="Grams"
                  className="w-12 bg-transparent text-center tabular outline-none"
                />
                <span className="text-soft">g</span>
                <button type="button" onClick={() => setGrams((g) => Math.min(5000, g + 10))} aria-label="10 grams more" className="text-tint">
                  <Plus className="size-5" />
                </button>
              </div>
              <label className="row hairline">
                <IconTile Icon={Hash} color="gray" />
                <span className="flex-1">Per 100 g</span>
                {known ? (
                  <span className="text-soft">{known.kcalPer100g} kcal</span>
                ) : (
                  <>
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
                      className="w-14 bg-transparent text-right tabular outline-none"
                    />
                    <span className="text-soft">kcal</span>
                  </>
                )}
              </label>
            </div>
            <FieldErrors errors={errors.kcal} />
          </section>
        )}

        <section>
          <h2 className="section-label">Ingredients · optional</h2>
          <div className="card px-4 py-2.5">
            <textarea
              value={ingredients}
              onChange={(event) => setIngredients(event.target.value)}
              rows={3}
              placeholder={"One per line\nquinoa 80 g"}
              aria-label="Ingredients, one per line"
              className="w-full resize-none bg-transparent outline-none"
            />
          </div>
        </section>

        {scanMessage && <p className="px-4 text-[13px] text-danger">{scanning ? "" : scanMessage}</p>}
        <FormMessage status={state.status} message={state.status === "error" ? state.message : undefined} />
      </div>
    </form>
  );
}
