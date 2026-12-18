"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { RuleError } from "@/lib/rules";
import { createGiftCard, registerVisit } from "@/lib/salon";

export type FormState = { error?: string; ok?: string } | null;

const pesosToCents = (v: FormDataEntryValue | null) => {
  const n = Number(String(v ?? "").replace(/[$,\s]/g, "") || 0);
  if (!Number.isFinite(n) || n < 0) throw new RuleError("Revisa los montos.");
  return Math.round(n * 100);
};

function friendly(e: unknown): string {
  if (e instanceof RuleError) return e.message;
  if (e instanceof Error && /sellos cambiaron|insuficiente|gift card/i.test(e.message)) return e.message;
  console.error(e);
  return "Algo salió mal. Intenta de nuevo.";
}

export async function registerVisitAction(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const clientId = String(form.get("clientId"));
  if (!String(form.get("notes") ?? "").trim()) return { error: "Escribe el servicio que se hizo." };
  try {
    const { plan } = await registerVisit({
      clientId,
      priceCents: pesosToCents(form.get("price")),
      useLoyaltyReward: form.get("useLoyalty") === "on",
      cashbackToUseCents: 0,
      notes: String(form.get("notes") ?? "").trim().slice(0, 300) || undefined,
    });
    revalidatePath(`/panel/clientas/${clientId}`);
    const fmt = (c: number) => `$${(c / 100).toFixed(2)}`;
    return {
      ok: plan.isFreeLoyalty
        ? "¡Cita gratis registrada! La tarjeta vuelve a empezar."
        : `Visita registrada. Cobrar ${fmt(plan.paidCents)}. Recuerda sellar su tarjeta de manicura o pedicura.`,
    };
  } catch (e) {
    return { error: friendly(e) };
  }
}

export async function createGiftCardAction(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  let code: string;
  try {
    const { getSettings } = await import("@/lib/salon");
    const { sendGiftCard } = await import("@/lib/notify");
    const { zonedToUtc } = await import("@/lib/time");
    const settings = await getSettings();
    const m = String(form.get("validUntil") ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return { error: "Elige hasta cuándo es válido el regalo." };
    const validUntil = zonedToUtc(Number(m[1]), Number(m[2]), Number(m[3]), 23, 59, settings.timezone);
    const amount = String(form.get("amount") ?? "").trim();
    const g = await createGiftCard({
      description: String(form.get("description") ?? ""),
      amountCents: amount ? pesosToCents(amount) : 0,
      validUntil,
      buyerName: String(form.get("buyerName") ?? ""),
      buyerPhone: String(form.get("buyerPhone") ?? "") || undefined,
      recipientName: String(form.get("recipientName") ?? ""),
      recipientPhone: String(form.get("recipientPhone") ?? ""),
      message: String(form.get("message") ?? "") || undefined,
    });
    await sendGiftCard(g, settings.timezone);
    code = g.code;
  } catch (e) {
    return { error: friendly(e) };
  }
  revalidatePath("/panel/gift-cards");
  redirect(`/panel/gift-cards?nueva=${code}`);
}

export async function giftCardStatusAction(form: FormData) {
  await requireOwner();
  const { setGiftCardStatus } = await import("@/lib/salon");
  const status = String(form.get("status"));
  if (status !== "redeemed" && status !== "active" && status !== "cancelled") return;
  await setGiftCardStatus(String(form.get("id")), status);
  revalidatePath("/panel/gift-cards");
}

export async function resendGiftCardAction(form: FormData) {
  await requireOwner();
  const { findGiftCard, getSettings } = await import("@/lib/salon");
  const { sendGiftCard } = await import("@/lib/notify");
  const g = await findGiftCard(String(form.get("code")));
  if (g) await sendGiftCard(g, (await getSettings()).timezone);
  revalidatePath("/panel/gift-cards");
}

export async function cancelAppointmentAction(form: FormData) {
  await requireOwner();
  const { cancelAppointment } = await import("@/lib/booking");
  await cancelAppointment(String(form.get("id")));
  revalidatePath("/panel/agenda");
}

export async function bookFromPanelAction(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const { bookManual } = await import("@/lib/booking");
  const { getSettings } = await import("@/lib/salon");
  const { zonedToUtc } = await import("@/lib/time");
  try {
    const d = String(form.get("date") ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const t = String(form.get("time") ?? "").match(/^(\d{2}):(\d{2})$/);
    if (!d || !t) return { error: "Elige el día y la hora." };
    const { timezone } = await getSettings();
    const start = zonedToUtc(Number(d[1]), Number(d[2]), Number(d[3]), Number(t[1]), Number(t[2]), timezone);
    const r = await bookManual({
      clientName: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? ""),
      description: String(form.get("description") ?? "").slice(0, 200),
      start,
      durationMin: 60, // duración fija; la manicurista ya no la elige
    });
    revalidatePath("/panel/agenda");
    return {
      ok: `Cita agendada: ${r.client.name}, ${r.when}.${r.clashesWithCalendar ? " Ojo: en tu Google Calendar ya tenías algo a esa hora." : ""}`,
    };
  } catch (e) {
    return { error: friendly(e) };
  }
}

export async function saveAvailabilityAction(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const { db, must } = await import("@/lib/db");
  const rows: { weekday: number; start_time: string; end_time: string }[] = [];
  for (let d = 0; d < 7; d++) {
    if (form.get(`on_${d}`) !== "on") continue;
    const start = String(form.get(`start_${d}`));
    const end = String(form.get(`end_${d}`));
    if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end) || end <= start) {
      return { error: "Revisa los horarios: la hora de cierre debe ser después de la de apertura." };
    }
    rows.push({ weekday: d, start_time: start, end_time: end });
  }
  must(await db().from("availability").delete().gte("weekday", 0));
  if (rows.length) must(await db().from("availability").insert(rows));
  revalidatePath("/panel/ajustes");
  return { ok: "Horario guardado. El asistente solo ofrecerá estos horarios." };
}

export async function saveServiceAction(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const { db, must } = await import("@/lib/db");
  try {
    const id = String(form.get("id") ?? "");
    const row = {
      name: String(form.get("name") ?? "").trim(),
      price_cents: pesosToCents(form.get("price")),
      duration_min: Number(form.get("duration")) || 60,
      maintenance_days: Number(form.get("maintenance")) || null,
      active: form.get("active") === "on",
    };
    if (!row.name) return { error: "Escribe el nombre del servicio." };
    if (id) must(await db().from("services").update(row).eq("id", id));
    else must(await db().from("services").insert(row));
    revalidatePath("/panel/ajustes");
    return { ok: "Servicio guardado." };
  } catch (e) {
    return { error: friendly(e) };
  }
}

export async function saveSettingsAction(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const { db, must } = await import("@/lib/db");
  const percent = Number(form.get("cashbackPercent"));
  const months = Number(form.get("cashbackMonths"));
  const target = Number(form.get("loyaltyTarget"));
  const manicureTarget = Number(form.get("manicureTarget") ?? 6);
  const pedicureTarget = Number(form.get("pedicureTarget") ?? 6);
  const okTarget = (n: number) => n >= 2 && n <= 20;
  if (!(percent >= 0 && percent <= 50) || !(months >= 1) || !okTarget(target) || !okTarget(manicureTarget) || !okTarget(pedicureTarget)) {
    return { error: "Revisa los valores." };
  }
  const { normalizePhone } = await import("@/lib/rules");
  const salonName = String(form.get("salonName") ?? "").trim().slice(0, 60);
  if (!salonName) return { error: "Escribe el nombre del salón." };
  const rawPhone = String(form.get("whatsappPhone") ?? "").trim();
  const whatsappPhone = rawPhone ? normalizePhone(rawPhone) : null;
  if (whatsappPhone && whatsappPhone.length !== 12) return { error: "El WhatsApp del salón debe tener 10 dígitos." };
  must(
    await db()
      .from("settings")
      .update({ salon_name: salonName, cashback_percent: percent, cashback_expiry_months: months, loyalty_target: target, whatsapp_phone: whatsappPhone })
      .eq("id", 1),
  );
  // Aparte, para no romper el guardado si aún no se corre el SQL de la tarjeta de manicura.
  const m = await db().from("settings").update({ manicure_target: manicureTarget, pedicure_target: pedicureTarget }).eq("id", 1);
  if (m.error) console.error("manicure/pedicure_target", m.error.message);
  revalidatePath("/panel", "layout");
  return { ok: "Ajustes guardados." };
}

export async function changePasswordAction(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const { checkPassword, setPassword, startSession } = await import("@/lib/auth");
  const { clientIp, isLimited, recordEvent } = await import("@/lib/ratelimit");
  const ip = await clientIp();
  if (await isLimited("login_fail", ip, 5, 15)) return { error: "Demasiados intentos. Espera 15 minutos." };
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (!(await checkPassword(current))) {
    await recordEvent("login_fail", ip);
    return { error: "La contraseña actual no es correcta." };
  }
  if (next.length < 8) return { error: "La nueva contraseña debe tener al menos 8 caracteres." };
  if (next !== confirm) return { error: "Las dos contraseñas nuevas no coinciden." };
  if (next === current) return { error: "La nueva contraseña debe ser diferente a la actual." };
  try {
    await setPassword(next);
  } catch (e) {
    if (e instanceof Error && /admin_password_hash/.test(e.message)) {
      return { error: "Falta actualizar la base de datos (paso de SQL pendiente)." };
    }
    return { error: friendly(e) };
  }
  await startSession(); // mantiene la sesión en este celular; las demás se cierran
  return { ok: "Contraseña cambiada. Se cerró la sesión en los demás dispositivos." };
}

export async function stampCardAction(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const { stampCard } = await import("@/lib/salon");
  const clientId = String(form.get("clientId"));
  const kind = form.get("kind") === "pedicure" ? "pedicure" : "manicure";
  const name = kind === "pedicure" ? "pedicura" : "manicura";
  try {
    const r = await stampCard(clientId, kind);
    revalidatePath(`/panel/clientas/${clientId}`);
    return {
      ok: r.free
        ? `¡${name[0].toUpperCase()}${name.slice(1)} gratis canjeada! La tarjeta vuelve a empezar.`
        : `Sello de ${name} puesto: ${r.stamps} de ${r.target - 1}.${r.stamps >= r.target - 1 ? ` ¡La próxima ${name} es gratis!` : ""}`,
    };
  } catch (e) {
    return { error: friendly(e) };
  }
}

/** La manicurista ya mandó el WhatsApp de un aviso: se quita de Notificaciones y baja el contador. */
export async function markNoticeAction(kind: "welcome" | "birthday" | "maintenance", clientId: string) {
  await requireOwner();
  const { markNotice } = await import("@/lib/salon");
  try {
    await markNotice(kind, clientId);
  } catch (e) {
    console.error("markNotice", e);
  }
  revalidatePath("/panel", "layout");
}
