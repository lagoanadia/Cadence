import type { Metadata } from "next";
import { AuthForm } from "@/features/auth/components/auth-form";
import { OAuthButtons } from "@/features/auth/components/oauth-buttons";
import { oauthProviders } from "@/lib/auth";

export const metadata: Metadata = { title: "Entrar" };

// Auth.js sends the user back here with ?error=… when an OAuth login fails
const ERROR_MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked:
    "Este email ya tiene una cuenta con contraseña. Entra con tu email y contraseña.",
  AccessDenied: "Acceso denegado. Inténtalo de nuevo.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  const errorMessage =
    typeof error === "string" ? (ERROR_MESSAGES[error] ?? "Algo ha fallado. Inténtalo de nuevo.") : null;

  return (
    <div className="flex flex-col gap-4">
      {errorMessage && <p className="text-center text-[15px] text-danger">{errorMessage}</p>}
      <OAuthButtons google={oauthProviders.google} github={oauthProviders.github} />
      <AuthForm mode="login" />
    </div>
  );
}
