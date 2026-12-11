"use server";

import { redirect } from "next/navigation";
import { checkPassword, endSession, startSession } from "@/lib/auth";

export async function login(_prev: string | null, formData: FormData): Promise<string | null> {
  const password = String(formData.get("password") ?? "");
  if (!checkPassword(password)) return "Contraseña incorrecta.";
  await startSession();
  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/panel") || next.startsWith("/tarjeta") ? next : "/panel");
}

export async function logout() {
  await endSession();
  redirect("/login");
}
