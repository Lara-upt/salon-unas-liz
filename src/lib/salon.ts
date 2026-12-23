import "server-only";
import { randomBytes } from "node:crypto";
import { db, must } from "./db";
import {
  RuleError,
  cashbackBalance,
  generateGiftCardCode,
  normalizeGiftCardCode,
  normalizePhone,
  planVisit,
  type CashbackLot,
  type GiftCardInfo,
  type Settings,
} from "./rules";

export type Client = {
  id: string;
  name: string;
  phone: string;
  card_token: string;
  loyalty_stamps: number;
  manicure_stamps?: number;
  pedicure_stamps?: number;
  reminders_opt_out: boolean;
  birthday: string | null; // YYYY-MM-DD
  source: string; // "panel" | "qr" | "whatsapp"
  welcome_sent_at: string | null;
  birthday_greeted_year?: number | null;
  maintenance_reminded_at?: string | null;
  created_at: string;
};

export type Service = {
  id: string;
  name: string;
  price_cents: number;
  duration_min: number;
  maintenance_days: number | null;
  active: boolean;
};

export type GiftCard = {
  id: string;
  code: string;
  service_id: string | null;
  amount_cents: number;
  balance_cents: number;
  buyer_name: string;
  buyer_phone: string | null;
  recipient_name: string;
  recipient_phone: string | null;
  message: string | null;
  description: string | null;
  whatsapp_sent_at: string | null;
  status: "active" | "redeemed" | "cancelled";
  expires_at: string;
  created_at: string;
};

export async function getSettings(): Promise<Settings & { timezone: string; salonName: string; whatsappPhone: string | null; manicureTarget: number; pedicureTarget: number }> {
  const row = must(await db().from("settings").select("*").eq("id", 1).single());
  return {
    cashbackPercent: Number(row.cashback_percent),
    cashbackExpiryMonths: row.cashback_expiry_months,
    loyaltyTarget: row.loyalty_target,
    giftCardExpiryMonths: row.gift_card_expiry_months,
    timezone: row.timezone,
    salonName: row.salon_name,
    whatsappPhone: row.whatsapp_phone ?? null,
    manicureTarget: row.manicure_target ?? 6,
    pedicureTarget: row.pedicure_target ?? 6,
  };
}

export async function listServices(onlyActive = true): Promise<Service[]> {
  let q = db().from("services").select("*").order("name");
  if (onlyActive) q = q.eq("active", true);
  return must(await q);
}

export async function listClients(search?: string): Promise<Client[]> {
  let q = db().from("clients").select("*").order("name").limit(200);
  if (search) {
    const s = search.replace(/[%,()]/g, "");
    q = q.or(`name.ilike.%${s}%,phone.ilike.%${s.replace(/\D/g, "") || s}%`);
  }
  return must(await q);
}

export async function getClient(id: string): Promise<Client | null> {
  return must(await db().from("clients").select("*").eq("id", id).maybeSingle());
}

export async function getClientByToken(token: string): Promise<Client | null> {
  if (!/^[a-f0-9]{24}$/.test(token)) return null;
  return must(await db().from("clients").select("*").eq("card_token", token).maybeSingle());
}

export async function getClientByPhone(phone: string): Promise<Client | null> {
  return must(
    await db().from("clients").select("*").eq("phone", normalizePhone(phone)).maybeSingle(),
  );
}

export async function upsertClient(
  name: string,
  phone: string,
  opts: { birthday?: string | null; source?: string } = {},
): Promise<Client> {
  const normalized = normalizePhone(phone);
  if (normalized.length < 12) throw new RuleError("El teléfono debe tener 10 dígitos.");
  const existing = await getClientByPhone(normalized);
  if (existing) {
    if (opts.birthday && !existing.birthday) {
      return must(await db().from("clients").update({ birthday: opts.birthday }).eq("id", existing.id).select().single());
    }
    return existing;
  }
  return must(
    await db()
      .from("clients")
      .insert({ name: name.trim(), phone: normalized, birthday: opts.birthday ?? null, source: opts.source ?? "panel" })
      .select()
      .single(),
  );
}

/** Clientas que se registraron con el QR en los últimos días. */
export async function recentQrSignups(days = 14): Promise<Client[]> {
  return must(
    await db()
      .from("clients")
      .select("*")
      .eq("source", "qr")
      .is("welcome_sent_at", null)
      .gte("created_at", new Date(Date.now() - days * 86_400_000).toISOString())
      .order("created_at", { ascending: false }),
  );
}

/** Clientas que cumplen años en el mes indicado (1-12) y aún no se felicitan este año. */
export async function birthdaysInMonth(month: number, year = new Date().getFullYear()): Promise<Client[]> {
  const rows = must(await db().from("clients").select("*").not("birthday", "is", null)) as Client[];
  return rows
    .filter((c) => Number(c.birthday!.slice(5, 7)) === month && c.birthday_greeted_year !== year)
    .sort((a, b) => a.birthday!.slice(8).localeCompare(b.birthday!.slice(8)));
}

export async function getCashbackLots(clientId: string): Promise<CashbackLot[]> {
  const rows = must(
    await db()
      .from("cashback_lots")
      .select("id, remaining_cents, expires_at, created_at")
      .eq("client_id", clientId)
      .gt("remaining_cents", 0),
  );
  return rows.map((r) => ({
    id: r.id,
    remainingCents: r.remaining_cents,
    expiresAt: new Date(r.expires_at),
    createdAt: new Date(r.created_at),
  }));
}

export async function getClientSummary(client: Client) {
  const now = new Date();
  const [lots, visits, settings] = await Promise.all([
    getCashbackLots(client.id),
    db()
      .from("visits")
      .select("id, created_at, price_cents, paid_cents, cashback_earned_cents, cashback_used_cents, gift_card_used_cents, is_free_loyalty, notes, services(name)")
      .eq("client_id", client.id)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(must),
    getSettings(),
  ]);
  const balance = cashbackBalance(lots, now);
  const soonest = lots
    .filter((l) => l.expiresAt > now)
    .sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime())[0];
  return {
    balanceCents: balance,
    nextExpiry: soonest ? { cents: soonest.remainingCents, at: soonest.expiresAt } : null,
    visits: visits as unknown as Array<{
      id: string;
      created_at: string;
      price_cents: number;
      paid_cents: number;
      cashback_earned_cents: number;
      cashback_used_cents: number;
      gift_card_used_cents: number;
      is_free_loyalty: boolean;
      notes: string | null;
      services: { name: string } | null;
    }>,
    settings,
  };
}

export async function findGiftCard(code: string): Promise<GiftCard | null> {
  return must(
    await db().from("gift_cards").select("*").eq("code", normalizeGiftCardCode(code)).maybeSingle(),
  );
}

export async function listGiftCards(): Promise<GiftCard[]> {
  return must(await db().from("gift_cards").select("*").order("created_at", { ascending: false }).limit(200));
}

export async function createGiftCard(input: {
  description: string;
  amountCents?: number;
  validUntil: Date;
  buyerName: string;
  buyerPhone?: string;
  recipientName: string;
  recipientPhone: string;
  message?: string;
}): Promise<GiftCard> {
  const description = input.description.trim();
  if (!description) throw new RuleError("Escribe qué se va a regalar.");
  if (!input.buyerName.trim() || !input.recipientName.trim()) throw new RuleError("Escribe quién regala y para quién es.");
  const recipientPhone = normalizePhone(input.recipientPhone);
  if (recipientPhone.length !== 12) throw new RuleError("El WhatsApp de quien recibe debe tener 10 dígitos.");
  if (input.validUntil <= new Date()) throw new RuleError("La fecha de vigencia debe ser futura.");
  const amount = input.amountCents ?? 0;

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateGiftCardCode((n) => randomBytes(n));
    const res = await db()
      .from("gift_cards")
      .insert({
        code,
        description,
        amount_cents: amount,
        balance_cents: amount,
        buyer_name: input.buyerName.trim(),
        buyer_phone: input.buyerPhone ? normalizePhone(input.buyerPhone) : null,
        recipient_name: input.recipientName.trim(),
        recipient_phone: recipientPhone,
        message: input.message?.trim() || null,
        expires_at: input.validUntil.toISOString(),
      })
      .select()
      .single();
    if (!res.error) return res.data as GiftCard;
    if (!res.error.message.includes("duplicate")) throw new Error(res.error.message);
  }
  throw new Error("No se pudo generar un código único, intenta de nuevo.");
}

export async function setGiftCardStatus(id: string, status: GiftCard["status"]) {
  must(await db().from("gift_cards").update({ status }).eq("id", id));
}

export async function registerVisit(input: {
  clientId: string;
  serviceId?: string;
  appointmentId?: string;
  priceCents: number;
  useLoyaltyReward: boolean;
  cashbackToUseCents: number;
  giftCardCode?: string;
  notes?: string;
}) {
  const client = await getClient(input.clientId);
  if (!client) throw new RuleError("Clienta no encontrada.");
  const [settings, lots] = await Promise.all([getSettings(), getCashbackLots(client.id)]);

  let giftCard: (GiftCardInfo & { id: string }) | undefined;
  if (input.giftCardCode) {
    const g = await findGiftCard(input.giftCardCode);
    if (!g) throw new RuleError("No existe una gift card con ese código.");
    giftCard = {
      id: g.id,
      balanceCents: g.balance_cents,
      status: g.status,
      expiresAt: new Date(g.expires_at),
    };
  }

  const plan = planVisit({
    priceCents: input.priceCents,
    loyaltyStamps: client.loyalty_stamps,
    useLoyaltyReward: input.useLoyaltyReward,
    cashbackToUseCents: input.cashbackToUseCents,
    cashbackLots: lots,
    giftCard,
    now: new Date(),
    settings,
  });

  const visitId = must(
    await db().rpc("register_visit", {
      p: {
        client_id: client.id,
        service_id: input.serviceId ?? "",
        appointment_id: input.appointmentId ?? "",
        expected_stamps: client.loyalty_stamps,
        price_cents: input.priceCents,
        paid_cents: plan.paidCents,
        gift_card_id: plan.giftCardUsedCents > 0 ? giftCard?.id : "",
        gift_card_used_cents: plan.giftCardUsedCents,
        cashback_used_cents: plan.cashbackUsedCents,
        cashback_consumption: plan.cashbackConsumption,
        cashback_earned_cents: plan.cashbackEarnedCents,
        cashback_expires_at: plan.cashbackEarnedExpiresAt?.toISOString() ?? null,
        is_free_loyalty: plan.isFreeLoyalty,
        new_loyalty_stamps: plan.newLoyaltyStamps,
      },
    }),
  ) as string;
  if (input.notes) await db().from("visits").update({ notes: input.notes }).eq("id", visitId);

  return { visitId, plan, client };
}

const DEFAULT_MAINTENANCE_DAYS = Number(process.env.MANTENIMIENTO_DIAS ?? 21);

/** Clientas a las que ya les toca mantenimiento y no tienen cita próxima. */
export async function maintenanceDue(now = new Date()) {
  const visits = must(
    await db()
      .from("visits")
      .select("client_id, created_at, notes, services(name, maintenance_days), clients(*)")
      .gte("created_at", new Date(now.getTime() - 120 * 86_400_000).toISOString())
      .order("created_at", { ascending: false }),
  ) as unknown as {
    client_id: string;
    created_at: string;
    notes: string | null;
    services: { name: string; maintenance_days: number | null } | null;
    clients: { id: string; name: string; phone: string; card_token: string; loyalty_stamps: number; manicure_stamps?: number; reminders_opt_out: boolean; maintenance_reminded_at?: string | null };
  }[];
  const latest = new Map<string, (typeof visits)[number]>();
  for (const v of visits) if (!latest.has(v.client_id)) latest.set(v.client_id, v);

  const upcoming = new Set(
    (must(
      await db().from("appointments").select("client_id").eq("status", "booked").gte("starts_at", now.toISOString()),
    ) as { client_id: string }[]).map((a) => a.client_id),
  );

  const due = [];
  for (const v of latest.values()) {
    const days = v.services ? v.services.maintenance_days : DEFAULT_MAINTENANCE_DAYS;
    if (!days || v.clients.reminders_opt_out || upcoming.has(v.client_id)) continue;
    // Ya se le recordó después de su última visita: el aviso está atendido.
    if (v.clients.maintenance_reminded_at && v.clients.maintenance_reminded_at > v.created_at) continue;
    const since = Math.floor((now.getTime() - new Date(v.created_at).getTime()) / 86_400_000);
    if (since < days) continue;
    due.push({ client: v.clients, service: v.services?.name ?? v.notes ?? "uñas", daysSince: since });
  }
  return due.sort((a, b) => b.daysSince - a.daysSince);
}

export type StampKind = "manicure" | "pedicure";

/** Sella la tarjeta de manicura o pedicura (o canjea la gratis). Si viene de la agenda, marca la cita como atendida. */
export async function stampCard(clientId: string, kind: StampKind, appointmentId?: string): Promise<{ free: boolean; stamps: number; target: number }> {
  const { data, error } = await db().rpc("stamp_card", { p_client_id: clientId, p_kind: kind, p_appointment_id: appointmentId ?? null });
  if (error) {
    if (/stamp_card|pedicure|manicure/.test(error.message)) throw new RuleError("Falta actualizar la base de datos (SQL de las tarjetas de manicura y pedicura).");
    throw new Error(error.message);
  }
  return data as { free: boolean; stamps: number; target: number };
}

export type StampEvent = { id: string; kind: StampKind; action: "stamp" | "redeem"; stamps_after: number; created_at: string };

/** Historial de sellos y canjes de una clienta, lo más reciente primero. Si falta el SQL, regresa vacío. */
export async function stampHistory(clientId: string, limit = 50): Promise<StampEvent[]> {
  const { data, error } = await db()
    .from("stamp_events")
    .select("id, kind, action, stamps_after, created_at")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as StampEvent[];
}

/** Cuántos avisos hay en Notificaciones: nuevas por QR (14 días), cumpleaños del mes y mantenimiento. */
export async function notificationCount(now = new Date()): Promise<number> {
  const { zonedParts } = await import("./time");
  const settings = await getSettings();
  const [signups, birthdays, due] = await Promise.all([
    recentQrSignups(14),
    birthdaysInMonth(zonedParts(now, settings.timezone).month, zonedParts(now, settings.timezone).year),
    maintenanceDue(now),
  ]);
  return signups.length + birthdays.length + due.length;
}

export type NoticeKind = "welcome" | "birthday" | "maintenance";

/** Marca un aviso como atendido para que baje el contador de Notificaciones. */
export async function markNotice(kind: NoticeKind, clientId: string, now = new Date()) {
  const { zonedParts } = await import("./time");
  const settings = await getSettings();
  const patch =
    kind === "welcome"
      ? { welcome_sent_at: now.toISOString() }
      : kind === "birthday"
        ? { birthday_greeted_year: zonedParts(now, settings.timezone).year }
        : { maintenance_reminded_at: now.toISOString() };
  const { error } = await db().from("clients").update(patch).eq("id", clientId);
  if (error) throw new Error(error.message);
}
