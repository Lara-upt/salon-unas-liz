"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { RuleError } from "@/lib/rules";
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
    id = (await upsertClient(name, String(form.get("phone") ?? ""))).id;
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
