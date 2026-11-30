"use client";

import { Camera, Flame, Tag as TagIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { FieldErrors, FormMessage } from "@/components/ui/field";
import { IconTile, Tag } from "@/components/ui/ios";
import { NavBar } from "@/components/ui/screen";
import { SLOT_COLOR } from "./meal-icon";
import { normalize } from "@/features/assistant/plan";
import { resizeImage } from "@/lib/resize-image";
import { useActionForm } from "@/lib/use-action-form";
import { logMealAction } from "../actions";
import {
  MEAL_SLOTS,
  type MealSlotKey,
  SLOT_LABELS,
  slotForHour,
} from "../kcal";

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
  editing?: {
    id: string;
    name: string;
    slot: MealSlotKey;
    grams: number | null;
    kcal: number;
    ingredients: string;
    eaten: boolean;
    hasPhoto: boolean;
  };
  /** False when there's nowhere to store photos: the photo row is hidden. */
  photosEnabled: boolean;
};

/**
 * Log, plan or edit one meal. Only the name is required; kcal are optional
 * and always typed by you (no estimates).
 * Few controls on purpose: the meal is guessed from the time (tap to change).
 */
export function AddFoodForm({
  foods,
  date,
  today,
  showKcal,
  startPlanned,
  initialSlot,
  editing,
  photosEnabled,
}: Props) {
  const router = useRouter();
  const [name, setName] = useState(editing?.name ?? "");
  // Kcal are optional and written by you: empty = not counted
  const [kcal, setKcal] = useState(
    editing && editing.kcal > 0 ? String(editing.kcal) : "",
  );
  const [slot, setSlot] = useState<MealSlotKey>(
    () => editing?.slot ?? initialSlot ?? slotForHour(new Date().getHours()),
  );
  const [ingredients, setIngredients] = useState(editing?.ingredients ?? "");
  // Photo: resized in the browser when picked, sent with the form
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(
    editing?.hasPhoto ? `/api/meal-photo/${editing.id}` : null,
  );
  const [removePhoto, setRemovePhoto] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  // Done = eaten already. Plan = for later (like planned movement): it shows a
  // "Planned" tag and only counts once ticked.
  const [planChoice, setPlanChoice] = useState(
    editing ? !editing.eaten : startPlanned,
  );
  const planned = planChoice;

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
    return foods
      .filter(
        (f) =>
          normalize(f.name).includes(wanted) && normalize(f.name) !== wanted,
      )
      .slice(0, 3);
  }, [name, foods]);

  function nextSlot() {
    setSlot(
      (current) =>
        MEAL_SLOTS[(MEAL_SLOTS.indexOf(current) + 1) % MEAL_SLOTS.length],
    );
  }

  const back = date === today ? "/food" : `/food?date=${date}`;

  return (
    <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="slot" value={slot} />
      {/* Simple mode: no calories at all; kcal mode: only what you typed (optional) */}
      <input type="hidden" name="kcal" value={showKcal ? kcal : ""} />
      <input type="hidden" name="eaten" value={planned ? "false" : "true"} />
      <input type="hidden" name="ingredients" value={ingredients} />
      {editing && <input type="hidden" name="id" value={editing.id} />}
      <input
        type="hidden"
        name="removePhoto"
        value={removePhoto ? "true" : "false"}
      />
      <input
        ref={photoInput}
        type="file"
        accept="image/*"
        hidden
        onChange={onPhoto}
      />

      <NavBar
        left={<Link href={back}>Cancelar</Link>}
        center={
          editing
            ? "Editar comida"
            : planned
              ? "Planificar comida"
              : "Añadir comida"
        }
        right={
          <button
            type="submit"
            disabled={pending}
            className="font-semibold disabled:opacity-40"
          >
            {pending
              ? "Guardando…"
              : editing
                ? "Guardar"
                : planned
                  ? "Planificar"
                  : "Añadir"}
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
              onChange={(event) => setName(event.target.value)}
              placeholder="¿Qué has comido?"
              aria-label="Nombre de la comida"
              autoComplete="off"
              autoFocus
              className="h-11 min-w-0 flex-1 bg-transparent font-medium outline-none"
            />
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
                  }}
                >
                  <Tag color="gray">{food.name}</Tag>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <button
            type="button"
            onClick={nextSlot}
            className="row w-full"
            aria-label={`Comida: ${SLOT_LABELS[slot]}. Toca para cambiar`}
          >
            <IconTile Icon={TagIcon} color="orange" />
            <span className="flex-1 text-left">Comida</span>
            <Tag color={SLOT_COLOR[slot]}>{SLOT_LABELS[slot]}</Tag>
          </button>
        </div>

        {showKcal && (
          <section>
            <label className="card row">
              <IconTile Icon={Flame} color="orange" />
              <span className="flex-1">Kcal · opcional</span>
              <input
                value={kcal}
                onChange={(event) =>
                  setKcal(event.target.value.replace(/\D/g, "").slice(0, 4))
                }
                inputMode="numeric"
                placeholder="—"
                aria-label="Kcal (opcional)"
                className="w-20 bg-transparent text-right tabular outline-none"
              />
            </label>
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
                <img
                  src={photoUrl}
                  alt="Foto de la comida"
                  className="size-20 rounded-[6px] object-cover"
                />
              ) : null}
              <button
                type="button"
                onClick={() => photoInput.current?.click()}
                className="flex items-center gap-1.5 text-[15px] text-tint"
              >
                <Camera className="size-[18px]" />{" "}
                {photoUrl ? "Cambiar foto" : "Añadir foto"}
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

        <FormMessage
          status={state.status}
          message={state.status === "error" ? state.message : undefined}
        />
      </div>
    </form>
  );
}
