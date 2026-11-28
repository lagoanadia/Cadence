"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FieldErrors, FormMessage, Input } from "@/components/ui/field";
import { loginAction, registerAction } from "@/features/auth/actions";
import { useActionForm } from "@/lib/use-action-form";

type Props = {
  mode: "login" | "register";
};

export function AuthForm({ mode }: Props) {
  // On success the action redirects to /home, so there's nothing to do here
  const { state, pending, onSubmit, errors } = useActionForm(mode === "login" ? loginAction : registerAction, () => {});

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2.5">
      {mode === "register" && (
        <div>
          <Input name="name" placeholder="Name" aria-label="Name" autoComplete="name" required />
          <FieldErrors errors={errors.name} />
        </div>
      )}
      <div>
        <Input name="email" type="email" placeholder="Email" aria-label="Email" autoComplete="email" required />
        <FieldErrors errors={errors.email} />
      </div>
      <div>
        <Input
          name="password"
          type="password"
          placeholder={mode === "register" ? "Password (8+ characters)" : "Password"}
          aria-label="Password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
        />
        <FieldErrors errors={errors.password} />
      </div>

      <FormMessage status={state.status} message={state.message} />

      <Button type="submit" disabled={pending} className="mt-1 w-full">
        {pending ? "One moment…" : mode === "login" ? "Log in" : "Create account"}
      </Button>

      <p className="mt-1 text-center text-[15px] text-ink-soft">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href="/register" className="font-semibold text-ink">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-ink">
              Log in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
