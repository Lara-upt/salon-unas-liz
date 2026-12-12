"use server";

import { redirect } from "next/navigation";
import { RuleError, normalizePhone } from "@/lib/rules";
import { getClientByPhone, upsertClient } from "@/lib/salon";

export type RegistroState = { error?: string; info?: string } | null;

const simplify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase().split(/\s+/)[0] ?? "";

// La clienta escanea el QR del salón y llega aquí. Si es nueva, se registra y ve su tarjeta.
// Si ya existe, pedimos que el nombre coincida para no mostrar la tarjeta de otra persona.
export async function registrarClienta(_: RegistroState, form: FormData): Promise<RegistroState> {
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  if (!name) return { error: "Escribe tu nombre." };
  if (phone.length !== 12) return { error: "Escribe tu WhatsApp a 10 dígitos." };

  let token: string;
  try {
    const existing = await getClientByPhone(phone);
    if (existing) {
      if (simplify(existing.name) !== simplify(name)) {
        return { info: "Ese número ya tiene tarjeta con otro nombre. Pídele a tu manicurista que te la muestre. 💅" };
      }
      token = existing.card_token;
    } else {
      token = (await upsertClient(name, phone)).card_token;
    }
  } catch (e) {
    if (e instanceof RuleError) return { error: e.message };
    console.error(e);
    return { error: "Algo salió mal, intenta de nuevo." };
  }
  redirect(`/tarjeta/${token}?nueva=1`);
}
