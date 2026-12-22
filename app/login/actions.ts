"use server";

import { redirect } from "next/navigation";
import { checkPassword, createSession, deleteSession } from "@/lib/auth";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const password = String(formData.get("password") ?? "");
  if (!checkPassword(password)) {
    // Pequeña pausa para frenar intentos repetidos
    await new Promise((r) => setTimeout(r, 600));
    return { error: "Contraseña incorrecta" };
  }
  await createSession();
  const next = String(formData.get("next") ?? "");
  // Solo rutas internas (evita redirecciones abiertas)
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
