// Reglas de negocio puras (sin base de datos) para cashback, tarjeta de
// fidelidad y gift cards. Todos los montos van en centavos de peso (MXN).

export type Settings = {
  cashbackPercent: number; // 5 = 5 %
  cashbackExpiryMonths: number; // 6
  loyaltyTarget: number; // 6 = la 6ª cita es gratis
  giftCardExpiryMonths: number; // 12
};

export const DEFAULT_SETTINGS: Settings = {
  cashbackPercent: 5,
  cashbackExpiryMonths: 6,
  loyaltyTarget: 6,
  giftCardExpiryMonths: 12,
};

export type CashbackLot = {
  id: string;
  remainingCents: number;
  expiresAt: Date;
  createdAt: Date;
};

export type GiftCardInfo = {
  id: string;
  balanceCents: number;
  status: "active" | "redeemed" | "cancelled";
  expiresAt: Date;
};

export type VisitInput = {
  priceCents: number;
  loyaltyStamps: number; // sellos actuales de la clienta
  useLoyaltyReward: boolean; // la clienta quiere usar su cita gratis
  cashbackToUseCents: number; // cuánto saldo quiere usar (0 = nada)
  cashbackLots: CashbackLot[];
  giftCard?: GiftCardInfo;
  now: Date;
  settings: Settings;
};

export type VisitPlan = {
  isFreeLoyalty: boolean;
  giftCardUsedCents: number;
  cashbackUsedCents: number;
  cashbackConsumption: { lotId: string; amountCents: number }[];
  paidCents: number; // lo que paga en efectivo/tarjeta
  cashbackEarnedCents: number;
  cashbackEarnedExpiresAt: Date | null;
  newLoyaltyStamps: number;
};

export class RuleError extends Error {}

export function addMonths(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}

/** Saldo de cashback vigente (no vencido). */
export function cashbackBalance(lots: CashbackLot[], now: Date): number {
  return lots
    .filter((l) => l.expiresAt > now && l.remainingCents > 0)
    .reduce((sum, l) => sum + l.remainingCents, 0);
}

/** Sellos que faltan para la cita gratis. */
export function loyaltyRewardAvailable(stamps: number, s: Settings): boolean {
  return stamps >= s.loyaltyTarget - 1;
}

/**
 * Calcula todo lo que pasa en una visita. Orden de aplicación:
 * 1) cita gratis de fidelidad (cubre todo), 2) gift card, 3) cashback,
 * 4) el resto se paga. Solo lo pagado en dinero genera cashback.
 */
export function planVisit(input: VisitInput): VisitPlan {
  const { priceCents, settings: s, now } = input;
  if (!Number.isInteger(priceCents) || priceCents < 0) {
    throw new RuleError("El precio no es válido.");
  }
  if (input.cashbackToUseCents < 0) {
    throw new RuleError("El cashback a usar no puede ser negativo.");
  }

  if (input.useLoyaltyReward) {
    if (!loyaltyRewardAvailable(input.loyaltyStamps, s)) {
      throw new RuleError(
        `La clienta aún no completa su tarjeta (${input.loyaltyStamps} de ${s.loyaltyTarget - 1} sellos).`,
      );
    }
    return {
      isFreeLoyalty: true,
      giftCardUsedCents: 0,
      cashbackUsedCents: 0,
      cashbackConsumption: [],
      paidCents: 0,
      cashbackEarnedCents: 0,
      cashbackEarnedExpiresAt: null,
      newLoyaltyStamps: 0,
    };
  }

  let remaining = priceCents;

  let giftCardUsedCents = 0;
  if (input.giftCard) {
    const g = input.giftCard;
    if (g.status !== "active") throw new RuleError("La gift card ya no está activa.");
    if (g.expiresAt <= now) throw new RuleError("La gift card está vencida.");
    giftCardUsedCents = Math.min(g.balanceCents, remaining);
    remaining -= giftCardUsedCents;
  }

  const available = cashbackBalance(input.cashbackLots, now);
  if (input.cashbackToUseCents > available) {
    throw new RuleError("La clienta no tiene suficiente saldo de cashback.");
  }
  const cashbackUsedCents = Math.min(input.cashbackToUseCents, remaining);
  remaining -= cashbackUsedCents;

  // Se consume primero el saldo que vence antes.
  const cashbackConsumption: VisitPlan["cashbackConsumption"] = [];
  let toConsume = cashbackUsedCents;
  const lots = input.cashbackLots
    .filter((l) => l.expiresAt > now && l.remainingCents > 0)
    .sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime());
  for (const lot of lots) {
    if (toConsume === 0) break;
    const take = Math.min(lot.remainingCents, toConsume);
    cashbackConsumption.push({ lotId: lot.id, amountCents: take });
    toConsume -= take;
  }

  const paidCents = remaining;
  const cashbackEarnedCents = Math.floor((paidCents * s.cashbackPercent) / 100);

  return {
    isFreeLoyalty: false,
    giftCardUsedCents,
    cashbackUsedCents,
    cashbackConsumption,
    paidCents,
    cashbackEarnedCents,
    cashbackEarnedExpiresAt:
      cashbackEarnedCents > 0 ? addMonths(now, s.cashbackExpiryMonths) : null,
    newLoyaltyStamps: Math.min(input.loyaltyStamps + 1, s.loyaltyTarget - 1),
  };
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0/O/1/I

/** Código legible de gift card, p. ej. "LIZ-7KQ4-M2XA". */
export function generateGiftCardCode(random: (n: number) => Uint8Array): string {
  const bytes = random(8);
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    if (i === 3) out += "-";
  }
  return `LIZ-${out}`;
}

export function normalizeGiftCardCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

/** Normaliza teléfonos de México a formato internacional sin "+", p. ej. 5218112345678 -> 528112345678. */
export function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 10) digits = `52${digits}`;
  // WhatsApp a veces manda números de México con el "1" antiguo.
  if (digits.length === 13 && digits.startsWith("521")) digits = `52${digits.slice(3)}`;
  return digits;
}

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(cents / 100);
}

/** Valida una fecha de cumpleaños "YYYY-MM-DD". Devuelve null si viene vacía. */
export function parseBirthday(raw: string, now = new Date()): string | null {
  const v = raw.trim();
  if (!v) return null;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) throw new RuleError("Revisa tu fecha de cumpleaños.");
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d || y < 1920 || date > now) {
    throw new RuleError("Revisa tu fecha de cumpleaños.");
  }
  return v;
}

/** ¿Hoy (fecha local "YYYY-MM-DD") es su cumpleaños? El 29 de febrero se celebra el 28 en años no bisiestos. */
export function isBirthdayToday(birthday: string, todayKey: string): boolean {
  const md = birthday.slice(5);
  const today = todayKey.slice(5);
  if (md === today) return true;
  const year = Number(todayKey.slice(0, 4));
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return md === "02-29" && !leap && today === "02-28";
}

export function formatBirthday(birthday: string): string {
  const [, m, d] = birthday.split("-").map(Number);
  return new Date(Date.UTC(2000, m - 1, d)).toLocaleDateString("es-MX", { day: "numeric", month: "long", timeZone: "UTC" });
}
