import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS as S,
  addMonths,
  cashbackBalance,
  generateGiftCardCode,
  normalizePhone,
  parseBirthday,
  isBirthdayToday,
  formatBirthday,
  planVisit,
  type CashbackLot,
} from "./rules";

const now = new Date("2026-12-11T18:00:00Z");
const base = {
  priceCents: 30000,
  loyaltyStamps: 0,
  useLoyaltyReward: false,
  cashbackToUseCents: 0,
  cashbackLots: [] as CashbackLot[],
  now,
  settings: S,
};

describe("cashback", () => {
  it("gana 5% de lo pagado y vence en 6 meses", () => {
    const p = planVisit(base);
    expect(p.paidCents).toBe(30000);
    expect(p.cashbackEarnedCents).toBe(1500);
    expect(p.cashbackEarnedExpiresAt?.toISOString()).toBe("2027-06-11T18:00:00.000Z");
  });

  it("no cuenta saldo vencido", () => {
    const lots = [
      { id: "a", remainingCents: 1000, expiresAt: new Date("2026-12-01"), createdAt: now },
      { id: "b", remainingCents: 500, expiresAt: new Date("2027-01-01"), createdAt: now },
    ];
    expect(cashbackBalance(lots, now)).toBe(500);
    expect(() => planVisit({ ...base, cashbackLots: lots, cashbackToUseCents: 1000 })).toThrow();
  });

  it("usa primero el saldo que vence antes y solo gana sobre lo pagado", () => {
    const lots = [
      { id: "late", remainingCents: 2000, expiresAt: new Date("2027-05-01"), createdAt: now },
      { id: "soon", remainingCents: 1000, expiresAt: new Date("2027-01-01"), createdAt: now },
    ];
    const p = planVisit({ ...base, cashbackLots: lots, cashbackToUseCents: 2500 });
    expect(p.cashbackConsumption).toEqual([
      { lotId: "soon", amountCents: 1000 },
      { lotId: "late", amountCents: 1500 },
    ]);
    expect(p.paidCents).toBe(27500);
    expect(p.cashbackEarnedCents).toBe(1375);
  });

  it("no usa más cashback que el precio", () => {
    const lots = [{ id: "a", remainingCents: 50000, expiresAt: new Date("2027-05-01"), createdAt: now }];
    const p = planVisit({ ...base, cashbackLots: lots, cashbackToUseCents: 50000 });
    expect(p.cashbackUsedCents).toBe(30000);
    expect(p.paidCents).toBe(0);
    expect(p.cashbackEarnedCents).toBe(0);
  });
});

describe("tarjeta de fidelidad (6ª gratis)", () => {
  it("suma un sello por visita pagada", () => {
    expect(planVisit({ ...base, loyaltyStamps: 3 }).newLoyaltyStamps).toBe(4);
  });

  it("no pasa de 5 sellos", () => {
    expect(planVisit({ ...base, loyaltyStamps: 5 }).newLoyaltyStamps).toBe(5);
  });

  it("la 6ª es gratis, reinicia sellos y no genera cashback", () => {
    const p = planVisit({ ...base, loyaltyStamps: 5, useLoyaltyReward: true });
    expect(p).toMatchObject({ isFreeLoyalty: true, paidCents: 0, cashbackEarnedCents: 0, newLoyaltyStamps: 0 });
  });

  it("no deja canjear antes de tiempo", () => {
    expect(() => planVisit({ ...base, loyaltyStamps: 4, useLoyaltyReward: true })).toThrow(/4 de 5/);
  });
});

describe("gift cards", () => {
  const gift = { id: "g", balanceCents: 20000, status: "active" as const, expiresAt: new Date("2027-12-01") };

  it("se aplica antes del cashback y el resto se paga", () => {
    const p = planVisit({ ...base, giftCard: gift });
    expect(p.giftCardUsedCents).toBe(20000);
    expect(p.paidCents).toBe(10000);
    expect(p.cashbackEarnedCents).toBe(500);
    expect(p.newLoyaltyStamps).toBe(1);
  });

  it("rechaza vencidas o usadas", () => {
    expect(() => planVisit({ ...base, giftCard: { ...gift, expiresAt: new Date("2026-01-01") } })).toThrow(/vencida/);
    expect(() => planVisit({ ...base, giftCard: { ...gift, status: "redeemed" } })).toThrow(/activa/);
  });

  it("genera códigos legibles", () => {
    const code = generateGiftCardCode((n) => new Uint8Array(n).map((_, i) => i * 7));
    expect(code).toMatch(/^LIZ-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  });
});

describe("utilidades", () => {
  it("normaliza teléfonos de México", () => {
    expect(normalizePhone("81 1234 5678")).toBe("528112345678");
    expect(normalizePhone("+52 1 81 1234 5678")).toBe("528112345678");
  });
  it("suma meses sin desbordar", () => {
    expect(addMonths(new Date("2026-08-31T00:00:00Z"), 6).toISOString()).toBe("2027-02-28T00:00:00.000Z");
  });
});

describe("cumpleaños", () => {
  it("valida la fecha", () => {
    expect(parseBirthday("1995-03-14", now)).toBe("1995-03-14");
    expect(parseBirthday("", now)).toBeNull();
    expect(() => parseBirthday("1995-02-30", now)).toThrow();
    expect(() => parseBirthday("2030-01-01", now)).toThrow();
  });
  it("detecta el día, incluso 29 de febrero", () => {
    expect(isBirthdayToday("1995-12-11", "2026-12-11")).toBe(true);
    expect(isBirthdayToday("1996-02-29", "2027-02-28")).toBe(true);
    expect(isBirthdayToday("1996-02-29", "2028-02-28")).toBe(false);
  });
  it("formatea", () => {
    expect(formatBirthday("1995-03-14")).toBe("14 de marzo");
  });
});
