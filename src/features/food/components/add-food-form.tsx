"use client";

import { Barcode, Camera, Hash, Minus, Plus, Scale, ScanText, Sparkles, Tag as TagIcon } from "lucide-react";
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

type Props = {
  foods: Food[];
  date: string;
  today: string;
  /** In simple mode nothing about kcal is shown or asked. */
  showKcal: boolean;
  /** Open in "Plan" (e.g. from a future day); you can still switch to Done. */
  startPlanned: boolean;
  /** Opened from an empty cell of the week table: that cell's meal. */
  initialSlot?: MealSlotKey;
  /** When set, the form edits this meal instead of adding a new one. */
  editing?: { id: string; name: string; slot: MealSlotKey; grams: number | null; kcal: number; ingredients: string; eaten: boolean; hasPhoto: boolean };
  /** False when there's nowhere to store photos: the photo row is hidden. */
  photosEnabled: boolean;
};

/**
 * Log or plan one food. The big number is the live kcal estimate.
 * kcal per 100 g × grams; the food is remembered, so next time it's one tap.
 * Few controls on purpose: the meal is guessed from the time (tap to change).
 */
export function AddFoodForm({ foods, date, today, showKcal, startPlanned, initialSlot, editing, photosEnabled }: Props) {
  const router = useRouter();
  const [name, setName] = useState(editing?.name ?? "");
  // Editing: kcal per 100 g comes back from the saved total and grams
  const [per100, setPer100] = useState(editing?.grams ? String(Math.round((editing.kcal * 100) / editing.grams)) : "");
  const [grams, setGrams] = useState(editing?.grams ?? 150);
  const [slot, setSlot] = useState<MealSlotKey>(() => editing?.slot ?? initialSlot ?? slotForHour(new Date().getHours()));
  const [ingredients, setIngredients] = useState(editing?.ingredients ?? "");
  // Photo: resized in the browser when picked, sent with the form
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(editing?.hasPhoto ? `/api/meal-photo/${editing.id}` : null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  // Done = eaten already. Plan = for later (like planned movement): it shows a
  // "Planned" tag and only counts once ticked.
  const [planChoice, setPlanChoice] = useState(editing ? !editing.eaten : startPlanned);
  const planned = planChoice;
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [scanning, startScan] = useTransition();
  const barcodeInput = useRef<HTMLInputElement>(null);
  // The server can't know the phone's features: render without the barcode
  // button there, then show it in the browser if supported (no hydration mismatch)
  const canScanBarcode = useSyncExternalStore(noSubscribe, barcodeSupported, () => false);
  const labelInput = useRef<HTMLInputElement>(null);

  const { state, pending, onSubmit, errors } = useActionForm(
    logMealAction,
    () => router.push(date === today ? "/food" : `/food?date=${date}`),
    (formData) => {
      if (photo) formData.set("photo", photo);
    },
  );

  async function onPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const small = await resizeImage(file);
    setPhoto(small);
    setRemovePhoto(false);
    setPhotoUrl(URL.createObjectURL(small));
  }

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
        setScanMessage("No encuentro un código de barras en esa foto.");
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
      <input type="hidden" name="ingredients" value={ingredients} />
      {editing && <input type="hidden" name="id" value={editing.id} />}
      <input type="hidden" name="removePhoto" value={removePhoto ? "true" : "false"} />
      <input ref={photoInput} type="file" accept="image/*" hidden onChange={onPhoto} />
      <input ref={barcodeInput} type="file" accept="image/*" capture="environment" hidden onChange={onBarcodePhoto} />
      <input ref={labelInput} type="file" accept="image/*" capture="environment" hidden onChange={onLabelPhoto} />

      <NavBar
        left={<Link href={back}>Cancelar</Link>}
        center={editing ? "Editar comida" : planned ? "Planificar comida" : "Añadir comida"}
        right={
          <button type="submit" disabled={pending || scanning} className="font-semibold disabled:opacity-40">
            {pending ? "Guardando…" : editing ? "Guardar" : planned ? "Planificar" : "Añadir"}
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
              onClick={() => setPlanChoice(option)}
              className={`flex-1 rounded-[7px] py-1.5 ${planned === option ? "bg-tint text-white" : ""}`}
            >
              {option ? "Para más tarde" : "Hecho"}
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
              placeholder="¿Qué has comido?"
              aria-label="Nombre de la comida"
              autoComplete="off"
              autoFocus
              className="h-11 min-w-0 flex-1 bg-transparent font-medium outline-none"
            />
            <button
              type="button"
              onClick={() => (canScanBarcode ? barcodeInput : labelInput).current?.click()}
              disabled={scanning}
              aria-label={canScanBarcode ? "Escanear código de barras" : "Foto de la etiqueta"}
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
          <button type="button" onClick={nextSlot} className="row w-full" aria-label={`Comida: ${SLOT_LABELS[slot]}. Toca para cambiar`}>
            <IconTile Icon={TagIcon} color="orange" />
            <span className="flex-1 text-left">Comida</span>
            <Tag color={SLOT_COLOR[slot]}>{SLOT_LABELS[slot]}</Tag>
          </button>
        </div>

        {showKcal && (
          <section>
            <h2 className="section-label">Kcal</h2>
            <div className="card">
              <div className="row">
                <IconTile Icon={Sparkles} color="yellow" />
                <span className="flex-1">{estimating ? "Calculando…" : estimated ? "Estimado por IA" : "Total"}</span>
                <span className="font-semibold tabular" aria-live="polite">
                  {kcal} kcal
                </span>
              </div>
              <div className="row hairline">
                <IconTile Icon={Scale} color="gray" />
                <span className="flex-1">Ración</span>
                <button type="button" onClick={() => setGrams((g) => Math.max(10, g - 10))} aria-label="10 gramos menos" className="text-tint">
                  <Minus className="size-5" />
                </button>
                <input
                  value={grams}
                  onChange={(event) => setGrams(Math.min(5000, Number(event.target.value.replace(/\D/g, "")) || 0))}
                  inputMode="numeric"
                  aria-label="Gramos"
                  className="w-12 bg-transparent text-center tabular outline-none"
                />
                <span className="text-soft">g</span>
                <button type="button" onClick={() => setGrams((g) => Math.min(5000, g + 10))} aria-label="10 gramos más" className="text-tint">
                  <Plus className="size-5" />
                </button>
              </div>
              <label className="row hairline">
                <IconTile Icon={Hash} color="gray" />
                <span className="flex-1">Por 100 g</span>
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
                      aria-label="kcal por 100 g"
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
          <h2 className="section-label">Ingredientes y foto · opcional</h2>
          <div className="card px-4 py-2.5">
            <textarea
              value={ingredients}
              onChange={(event) => setIngredients(event.target.value)}
              rows={3}
              placeholder={"Uno por línea, p. ej.:\nlentejas 80 g\ncebolla 1"}
              aria-label="Ingredientes, uno por línea"
              className="w-full resize-none bg-transparent outline-none"
            />
          </div>
          {photosEnabled && (
            <div className="mt-3 flex items-center gap-3">
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- private photo or local preview
                <img src={photoUrl} alt="Foto de la comida" className="size-20 rounded-[6px] object-cover" />
              ) : null}
              <button type="button" onClick={() => photoInput.current?.click()} className="flex items-center gap-1.5 text-[15px] text-tint">
                <Camera className="size-[18px]" /> {photoUrl ? "Cambiar foto" : "Añadir foto"}
              </button>
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setPhoto(null);
                    setPhotoUrl(null);
                    setRemovePhoto(true);
                  }}
                  className="text-[15px] text-soft"
                >
                  Quitar
                </button>
              )}
            </div>
          )}
        </section>

        {scanMessage && <p className="px-4 text-[13px] text-danger">{scanning ? "" : scanMessage}</p>}
        <FormMessage status={state.status} message={state.status === "error" ? state.message : undefined} />
      </div>
    </form>
  );
}
