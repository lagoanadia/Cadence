"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldErrors, FormMessage } from "@/components/ui/field";
import { useActionForm } from "@/lib/use-action-form";
import { changePasswordAction, joinHouseholdAction, saveGoalsAction, setMealModeAction, setPartnerKcalAction, updateProfileAction } from "./actions";

type ToggleProps<T extends string> = {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  label: string;
};

/** iOS segmented control, used for appearance and meal mode. */
function Toggle<T extends string>({ options, value, onChange, label }: ToggleProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex w-[180px] rounded-[9px] bg-fill p-[2px] text-[13px] font-semibold">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          onClick={() => onChange(option)}
          className={`flex-1 rounded-[7px] py-1.5 capitalize ${value === option ? "bg-card shadow-[0_2px_6px_rgba(0,0,0,0.08)]" : ""}`}
        >
          {OPTION_LABELS[option] ?? option}
        </button>
      ))}
    </div>
  );
}

// ── Appearance: stored in this browser (localStorage), applied to <html data-theme> ──
const THEMES = ["light", "dark", "auto"] as const;
// What each toggle option is called on screen (the values stay in English in the code)
const OPTION_LABELS: Record<string, string> = { light: "Claro", dark: "Oscuro", auto: "Auto", simple: "Simple", kcal: "Kcal" };
type Theme = (typeof THEMES)[number];
const THEME_EVENT = "cadence:theme";

function readTheme(): Theme {
  try {
    const stored = localStorage.getItem("theme");
    return stored === "light" || stored === "dark" ? stored : "auto";
  } catch {
    return "auto";
  }
}

function subscribeTheme(callback: () => void) {
  window.addEventListener(THEME_EVENT, callback);
  return () => window.removeEventListener(THEME_EVENT, callback);
}

export function AppearanceToggle() {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "auto" as Theme);
  function change(next: Theme) {
    try {
      if (next === "auto") localStorage.removeItem("theme");
      else localStorage.setItem("theme", next);
    } catch {
      // Private browsing: the choice just won't be remembered
    }
    if (next === "auto") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.dataset.theme = next;
    window.dispatchEvent(new Event(THEME_EVENT));
  }
  return <Toggle options={THEMES} value={theme} onChange={change} label="Apariencia" />;
}

type MealModeProps = { mode: "simple" | "kcal" };

export function MealModeToggle({ mode }: MealModeProps) {
  const [value, setValue] = useState(mode);
  const [, startTransition] = useTransition();
  return (
    <Toggle
      options={["simple", "kcal"] as const}
      value={value}
      label="Modo de comidas"
      onChange={(next) => {
        setValue(next);
        startTransition(() => setMealModeAction(next));
      }}
    />
  );
}

type PartnerKcalProps = { partnerKcal: boolean };

/** Kcal mode only: does your partner see kcal on the meals you plan for them? */
export function PartnerKcalToggle({ partnerKcal }: PartnerKcalProps) {
  const [value, setValue] = useState(partnerKcal ? "kcal" : "simple");
  const [, startTransition] = useTransition();
  return (
    <Toggle
      options={["simple", "kcal"] as const}
      value={value}
      label="Partner sees"
      onChange={(next) => {
        setValue(next);
        startTransition(() => setPartnerKcalAction(next === "kcal"));
      }}
    />
  );
}

type GoalsProps = { kcalGoal: number; weightGoal: string };

/** Two editable rows and a Save that appears in the section. */
export function GoalsForm({ kcalGoal, weightGoal }: GoalsProps) {
  const { state, pending, onSubmit, errors } = useActionForm(saveGoalsAction, () => {});
  return (
    <form onSubmit={onSubmit}>
      <div className="card">
        <label className="row">
          <span className="flex-1">Kcal al día</span>
          <input name="kcalGoal" defaultValue={kcalGoal} inputMode="numeric" className="w-24 bg-transparent text-right text-soft outline-none" />
        </label>
        <label className="row hairline-full">
          <span className="flex-1">Peso objetivo (kg)</span>
          <input name="weightGoal" defaultValue={weightGoal} inputMode="decimal" placeholder="Opcional" className="w-24 bg-transparent text-right text-soft outline-none" />
        </label>
        <button type="submit" disabled={pending} className="row hairline-full w-full text-tint disabled:opacity-40">
          {pending ? "Guardando…" : "Guardar objetivos"}
        </button>
      </div>
      <FieldErrors errors={errors.kcalGoal ?? errors.weightGoal} />
      <div className="pt-1.5">
        <FormMessage status={state.status} message={state.message} />
      </div>
    </form>
  );
}

type ProfileProps = { name: string; timezone: string };

export function ProfileForm({ name, timezone }: ProfileProps) {
  const { state, pending, onSubmit, errors } = useActionForm(updateProfileAction, () => {});
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div>
        <div className="card">
          <label className="row">
            <span className="w-24 text-soft">Nombre</span>
            <input name="name" defaultValue={name} autoComplete="name" className="h-11 min-w-0 flex-1 bg-transparent outline-none" />
          </label>
          <label className="row hairline-full">
            <span className="w-24 text-soft">Zona horaria</span>
            <input name="timezone" defaultValue={timezone} className="h-11 min-w-0 flex-1 bg-transparent outline-none" />
          </label>
        </div>
        <FieldErrors errors={errors.name ?? errors.timezone} />
      </div>
      <FormMessage status={state.status} message={state.message} />
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Guardar"}
      </Button>
    </form>
  );
}

type PasswordProps = { hasPassword: boolean };

export function PasswordForm({ hasPassword }: PasswordProps) {
  const { state, pending, onSubmit, errors } = useActionForm(changePasswordAction, () => {});
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div>
        <div className="card">
          {hasPassword && (
            <label className="row">
              <span className="w-24 text-soft">Actual</span>
              <input name="current" type="password" autoComplete="current-password" className="h-11 min-w-0 flex-1 bg-transparent outline-none" />
            </label>
          )}
          <label className={`row ${hasPassword ? "hairline-full" : ""}`}>
            <span className="w-24 text-soft">Nueva</span>
            <input name="next" type="password" autoComplete="new-password" placeholder="8+ caracteres" className="h-11 min-w-0 flex-1 bg-transparent outline-none" />
          </label>
        </div>
        <FieldErrors errors={errors.current ?? errors.next} />
      </div>
      <FormMessage status={state.status} message={state.message} />
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : hasPassword ? "Cambiar contraseña" : "Poner contraseña"}
      </Button>
    </form>
  );
}

export function JoinHouseholdForm() {
  const { state, pending, onSubmit } = useActionForm(joinHouseholdAction, () => {});
  return (
    <form onSubmit={onSubmit}>
      <div className="card row">
        <input name="code" placeholder="Código de tu pareja" aria-label="Código de invitación" autoCapitalize="characters" className="h-11 min-w-0 flex-1 bg-transparent uppercase outline-none" />
        <button type="submit" disabled={pending} className="text-tint disabled:opacity-40">
          Unirme
        </button>
      </div>
      <div className="pt-1.5">
        <FormMessage status={state.status} message={state.message} />
      </div>
    </form>
  );
}
