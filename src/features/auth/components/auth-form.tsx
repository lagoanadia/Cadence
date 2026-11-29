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
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <div className="card">
        {mode === "register" && <Input name="name" placeholder="Name" aria-label="Name" autoComplete="name" required className="px-4" />}
        <Input
          name="email"
          type="email"
          placeholder="Email"
          aria-label="Email"
          autoComplete="email"
          required
          className={`px-4 ${mode === "register" ? "border-t-[0.5px] border-line" : ""}`}
        />
        <Input
          name="password"
          type="password"
          placeholder={mode === "register" ? "Password (8+ characters)" : "Password"}
          aria-label="Password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          className="border-t-[0.5px] border-line px-4"
        />
      </div>
      <FieldErrors errors={errors.name ?? errors.email ?? errors.password} />
      <FormMessage status={state.status} message={state.message} />

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "One moment…" : mode === "login" ? "Log in" : "Create account"}
      </Button>

      <p className="mt-2 text-center text-[15px] text-soft">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href="/register" className="text-tint">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="text-tint">
              Log in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
