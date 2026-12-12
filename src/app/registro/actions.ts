"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { sendWelcome } from "@/lib/notify";
import { RuleError, normalizePhone, parseBirthday } from "@/lib/rules";
import { getClientByPhone, upsertClient } from "@/lib/salon";

export type RegistroState = { error?: string; info?: string } | null;

const simplify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase().split(/\s+/)[0] ?? "";

// La clienta escanea el QR del salón y llega aquí. Si es nueva, se registra, ve su tarjeta
// y le llega por WhatsApp. Si ya existe, el nombre debe coincidir para no mostrar la tarjeta de otra.
export async function registrarClienta(_: RegistroState, form: FormData): Promise<RegistroState> {
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  if (!name) return { error: "Escribe tu nombre." };
  if (phone.length !== 12) return { error: "Escribe tu WhatsApp a 10 dígitos." };

  let token: string;
  try {
    const birthday = parseBirthday(String(form.get("birthday") ?? ""));
    const existing = await getClientByPhone(phone);
    if (existing && simplify(existing.name) !== simplify(name)) {
      return { info: "Ese número ya tiene tarjeta con otro nombre. Pídele a tu manicurista que te la muestre. 💅" };
    }
    const client = await upsertClient(name, phone, { birthday, source: "qr" });
    token = client.card_token;
    after(() => sendWelcome(client));
  } catch (e) {
    if (e instanceof RuleError) return { error: e.message };
    console.error(e);
    return { error: "Algo salió mal, intenta de nuevo." };
  }
  redirect(`/tarjeta/${token}?nueva=1`);
}
