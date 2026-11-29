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
        {mode === "register" && <Input name="name" placeholder="Nombre" aria-label="Nombre" autoComplete="name" required className="px-4" />}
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
          placeholder={mode === "register" ? "Contraseña (8+ caracteres)" : "Contraseña"}
          aria-label="Contraseña"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          className="border-t-[0.5px] border-line px-4"
        />
      </div>
      <FieldErrors errors={errors.name ?? errors.email ?? errors.password} />
      <FormMessage status={state.status} message={state.message} />

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Un momento…" : mode === "login" ? "Entrar" : "Crear cuenta"}
      </Button>

      <p className="mt-2 text-center text-[15px] text-soft">
        {mode === "login" ? (
          <>
            ¿Eres nueva?{" "}
            <Link href="/register" className="text-tint">
              Crea una cuenta
            </Link>
          </>
        ) : (
          <>
            ¿Ya tienes cuenta?{" "}
            <Link href="/login" className="text-tint">
              Entra
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
