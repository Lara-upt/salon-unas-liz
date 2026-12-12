"use server";

import { redirect } from "next/navigation";
import { checkPassword, endSession, startSession } from "@/lib/auth";
import { clientIp, isLimited, recordEvent } from "@/lib/ratelimit";

const MAX_FAILS = 5;
const WINDOW_MIN = 15;

export async function login(_prev: string | null, formData: FormData): Promise<string | null> {
  const ip = await clientIp();
  if (await isLimited("login_fail", ip, MAX_FAILS, WINDOW_MIN)) {
    return `Demasiados intentos. Espera ${WINDOW_MIN} minutos e intenta de nuevo.`;
  }
  const password = String(formData.get("password") ?? "");
  if (!(await checkPassword(password))) {
    await recordEvent("login_fail", ip);
    return "Contraseña incorrecta.";
  }
  await startSession();
  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/panel") || next.startsWith("/tarjeta/") ? next : "/panel");
}

export async function logout() {
  await endSession();
  redirect("/login");
}
