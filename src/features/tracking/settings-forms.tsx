"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldErrors, FormMessage, inputClass } from "@/components/ui/field";
import { useActionForm } from "@/lib/use-action-form";
import { changePasswordAction, joinHouseholdAction, saveGoalsAction, setMealModeAction, updateProfileAction } from "./actions";

type ToggleProps<T extends string> = {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  label: string;
};

/** Boxed segmented control (black = selected), used for appearance and meal mode. */
function Toggle<T extends string>({ options, value, onChange, label }: ToggleProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex w-full border-2 border-ink bg-card">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          onClick={() => onChange(option)}
          className={`flex-1 py-2.5 text-[15px] font-semibold ${value === option ? "bg-ink text-on-ink" : ""}`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

// ── Appearance: stored in this browser (localStorage), applied to <html data-theme> ──
const THEMES = ["light", "dark", "auto"] as const;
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
  return <Toggle options={THEMES} value={theme} onChange={change} label="Appearance" />;
}

type MealModeProps = { mode: "simple" | "kcal" };

export function MealModeToggle({ mode }: MealModeProps) {
  const [value, setValue] = useState(mode);
  const [, startTransition] = useTransition();
  return (
    <Toggle
      options={["simple", "kcal"] as const}
      value={value}
      label="Meal mode"
      onChange={(next) => {
        setValue(next);
        startTransition(() => setMealModeAction(next));
      }}
    />
  );
}

type GoalsProps = { kcalGoal: number; weightGoal: string };

export function GoalsForm({ kcalGoal, weightGoal }: GoalsProps) {
  const { state, pending, onSubmit, errors } = useActionForm(saveGoalsAction, () => {});
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <div className="flex gap-2">
        <label className="flex-1">
          <span className="label-mono">kcal per day</span>
          <input name="kcalGoal" defaultValue={kcalGoal} inputMode="numeric" className={`${inputClass} mt-1`} />
        </label>
        <label className="flex-1">
          <span className="label-mono">goal weight · kg</span>
          <input name="weightGoal" defaultValue={weightGoal} inputMode="decimal" placeholder="optional" className={`${inputClass} mt-1`} />
        </label>
      </div>
      <FieldErrors errors={errors.kcalGoal ?? errors.weightGoal} />
      <FormMessage status={state.status} message={state.message} />
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "saving…" : "save goals"}
      </Button>
    </form>
  );
}

type ProfileProps = { name: string; timezone: string };

export function ProfileForm({ name, timezone }: ProfileProps) {
  const { state, pending, onSubmit, errors } = useActionForm(updateProfileAction, () => {});
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <label>
        <span className="label-mono">name</span>
        <input name="name" defaultValue={name} autoComplete="name" className={`${inputClass} mt-1`} />
        <FieldErrors errors={errors.name} />
      </label>
      <label>
        <span className="label-mono">timezone</span>
        <input name="timezone" defaultValue={timezone} className={`${inputClass} mt-1`} />
        <FieldErrors errors={errors.timezone} />
      </label>
      <FormMessage status={state.status} message={state.message} />
      <Button type="submit" disabled={pending}>
        {pending ? "saving…" : "save"}
      </Button>
    </form>
  );
}

type PasswordProps = { hasPassword: boolean };

export function PasswordForm({ hasPassword }: PasswordProps) {
  const { state, pending, onSubmit, errors } = useActionForm(changePasswordAction, () => {});
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      {hasPassword && (
        <label>
          <span className="label-mono">current password</span>
          <input name="current" type="password" autoComplete="current-password" className={`${inputClass} mt-1`} />
          <FieldErrors errors={errors.current} />
        </label>
      )}
      <label>
        <span className="label-mono">new password · 8+ characters</span>
        <input name="next" type="password" autoComplete="new-password" className={`${inputClass} mt-1`} />
        <FieldErrors errors={errors.next} />
      </label>
      <FormMessage status={state.status} message={state.message} />
      <Button type="submit" disabled={pending}>
        {pending ? "saving…" : hasPassword ? "change password" : "set password"}
      </Button>
    </form>
  );
}

export function JoinHouseholdForm() {
  const { state, pending, onSubmit } = useActionForm(joinHouseholdAction, () => {});
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input name="code" placeholder="partner's code" aria-label="Partner's invite code" autoCapitalize="characters" className={`${inputClass} uppercase`} />
        <Button type="submit" variant="outline" disabled={pending}>
          join
        </Button>
      </div>
      <FormMessage status={state.status} message={state.message} />
    </form>
  );
}
