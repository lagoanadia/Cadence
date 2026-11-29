"use client";

import { Button } from "@/components/ui/button";
import { FieldErrors, FormMessage, inputClass } from "@/components/ui/field";
import { useActionForm } from "@/lib/use-action-form";
import { joinHouseholdAction, saveSettingsAction } from "./actions";

type SettingsProps = {
  kcalGoal: number;
  timezone: string;
};

export function SettingsForm({ kcalGoal, timezone }: SettingsProps) {
  const { state, pending, onSubmit, errors } = useActionForm(saveSettingsAction, () => {});
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="label-mono px-1">Daily kcal goal</span>
        <input name="kcalGoal" defaultValue={kcalGoal} inputMode="numeric" className={inputClass} />
        <FieldErrors errors={errors.kcalGoal} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="label-mono px-1">Timezone</span>
        <input name="timezone" defaultValue={timezone} className={inputClass} />
        <FieldErrors errors={errors.timezone} />
      </label>
      <FormMessage status={state.status} message={state.message} />
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}

export function JoinHouseholdForm() {
  const { state, pending, onSubmit } = useActionForm(joinHouseholdAction, () => {});
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input name="code" placeholder="Partner's code" aria-label="Partner's invite code" autoCapitalize="characters" className={`${inputClass} uppercase`} />
        <Button type="submit" variant="outline" disabled={pending}>
          Join
        </Button>
      </div>
      <FormMessage status={state.status} message={state.message} />
    </form>
  );
}
