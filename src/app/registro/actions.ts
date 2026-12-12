"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { db } from "@/lib/db";
import { sendWelcome } from "@/lib/notify";
import { clientIp, isLimited, recordEvent } from "@/lib/ratelimit";
import { RuleError, normalizePhone, parseBirthday } from "@/lib/rules";
import { getClientByPhone, upsertClient } from "@/lib/salon";

export type RegistroState = { error?: string; info?: string } | null;

const simplify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase().split(/\s+/)[0] ?? "";

const NOT_MATCHING =
  "Ese número ya tiene una tarjeta, pero los datos no coinciden. Pídele a tu manicurista que te la muestre. 💅";

// La clienta escanea el QR del salón y llega aquí.
// - Nueva: se registra, acepta el aviso de privacidad y ve su tarjeta.
// - Ya registrada: solo ve su tarjeta si coinciden nombre y cumpleaños, para que nadie vea la de otra.
export async function registrarClienta(_: RegistroState, form: FormData): Promise<RegistroState> {
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  if (!name) return { error: "Escribe tu nombre." };
  if (phone.length !== 12) return { error: "Escribe tu WhatsApp a 10 dígitos." };
  if (form.get("privacy") !== "on") return { error: "Para continuar acepta el aviso de privacidad." };

  const ip = await clientIp();
  if (await isLimited("registro", ip, 10, 60)) {
    return { error: "Se hicieron muchos intentos desde este dispositivo. Intenta más tarde o pide ayuda en el salón." };
  }
  await recordEvent("registro", ip);

  let token: string;
  try {
    const birthday = parseBirthday(String(form.get("birthday") ?? ""));
    const existing = await getClientByPhone(phone);
    if (existing) {
      const nameOk = simplify(existing.name) === simplify(name);
      const birthdayOk = !existing.birthday || existing.birthday === birthday;
      if (!nameOk || !birthdayOk) return { info: NOT_MATCHING };
    }
    const client = await upsertClient(name, phone, { birthday, source: "qr" });
    await db().from("clients").update({ privacy_accepted_at: new Date().toISOString() }).eq("id", client.id);
    token = client.card_token;
    if (!existing) after(() => sendWelcome(client));
  } catch (e) {
    if (e instanceof RuleError) return { error: e.message };
    console.error(e);
    return { error: "Algo salió mal, intenta de nuevo." };
  }
  redirect(`/tarjeta/${token}?nueva=1`);
}
