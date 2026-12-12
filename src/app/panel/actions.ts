"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { RuleError, parseBirthday } from "@/lib/rules";
import { createGiftCard, registerVisit, upsertClient } from "@/lib/salon";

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

export async function createClientAction(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  let id: string;
  try {
    const name = String(form.get("name") ?? "").trim();
    if (!name) return { error: "Escribe el nombre." };
    const birthday = parseBirthday(String(form.get("birthday") ?? ""));
    id = (await upsertClient(name, String(form.get("phone") ?? ""), { birthday, source: "panel" })).id;
  } catch (e) {
    return { error: friendly(e) };
  }
  redirect(`/panel/clientas/${id}`);
}

export async function registerVisitAction(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const clientId = String(form.get("clientId"));
  try {
    const { plan } = await registerVisit({
      clientId,
      serviceId: String(form.get("serviceId") ?? "") || undefined,
      priceCents: pesosToCents(form.get("price")),
      useLoyaltyReward: form.get("useLoyalty") === "on",
      cashbackToUseCents: pesosToCents(form.get("cashback")),
      giftCardCode: String(form.get("giftCard") ?? "").trim() || undefined,
    });
    revalidatePath(`/panel/clientas/${clientId}`);
    const fmt = (c: number) => `$${(c / 100).toFixed(2)}`;
    return {
      ok: plan.isFreeLoyalty
        ? "¡Cita gratis registrada! La tarjeta vuelve a empezar."
        : `Visita registrada. Cobrar ${fmt(plan.paidCents)}. Ganó ${fmt(plan.cashbackEarnedCents)} de cashback y un sello.`,
    };
  } catch (e) {
    return { error: friendly(e) };
  }
}

export async function createGiftCardAction(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  let code: string;
  try {
    const serviceId = String(form.get("serviceId") ?? "") || undefined;
    const g = await createGiftCard({
      serviceId,
      amountCents: serviceId ? undefined : pesosToCents(form.get("amount")),
      buyerName: String(form.get("buyerName") ?? ""),
      buyerPhone: String(form.get("buyerPhone") ?? "") || undefined,
      recipientName: String(form.get("recipientName") ?? ""),
      recipientPhone: String(form.get("recipientPhone") ?? "") || undefined,
      message: String(form.get("message") ?? "") || undefined,
    });
    if (!g.buyer_name || !g.recipient_name) throw new RuleError("Faltan nombres.");
    code = g.code;
  } catch (e) {
    return { error: friendly(e) };
  }
  revalidatePath("/panel/gift-cards");
  redirect(`/panel/gift-cards?nueva=${code}`);
}

export async function cancelAppointmentAction(form: FormData) {
  await requireOwner();
  const { cancelAppointment } = await import("@/lib/booking");
  await cancelAppointment(String(form.get("id")));
  revalidatePath("/panel/agenda");
}

export async function bookFromPanelAction(_: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const { bookAppointment } = await import("@/lib/booking");
  try {
    const r = await bookAppointment({
      clientName: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? ""),
      serviceId: String(form.get("serviceId") ?? ""),
      start: new Date(String(form.get("slot") ?? "")),
      source: "panel",
    });
    revalidatePath("/panel/agenda");
    return { ok: `Cita agendada: ${r.client.name}, ${r.service.name}, ${r.when}.` };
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
  if (!(percent >= 0 && percent <= 50) || !(months >= 1) || !(target >= 2 && target <= 20)) {
    return { error: "Revisa los valores." };
  }
  must(await db().from("settings").update({ cashback_percent: percent, cashback_expiry_months: months, loyalty_target: target }).eq("id", 1));
  revalidatePath("/panel", "layout");
  return { ok: "Ajustes guardados." };
}
