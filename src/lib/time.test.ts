import { describe, expect, it } from "vitest";
import { computeSlots, localDateKey, zonedToUtc } from "./time";

const TZ = "America/Mexico_City"; // UTC-6 todo el año
const rules = [{ weekday: 6, start_time: "10:00", end_time: "13:00" }]; // sábados 10 a 13

describe("zonas horarias", () => {
  it("convierte hora local a UTC", () => {
    expect(zonedToUtc(2026, 12, 12, 10, 0, TZ).toISOString()).toBe("2026-12-12T16:00:00.000Z");
  });
  it("usa la fecha local", () => {
    expect(localDateKey(new Date("2026-12-12T03:00:00Z"), TZ)).toBe("2026-12-11");
  });
});

describe("horarios libres", () => {
  const from = new Date("2026-12-11T18:00:00Z"); // viernes 12:00 local

  it("ofrece horarios dentro del horario y que alcancen para el servicio", () => {
    const slots = computeSlots({ from, days: 2, durationMin: 60, rules, busy: [], timeZone: TZ });
    expect(slots.map((s) => s.toISOString())).toEqual([
      "2026-12-12T16:00:00.000Z", // 10:00
      "2026-12-12T16:30:00.000Z",
      "2026-12-12T17:00:00.000Z",
      "2026-12-12T17:30:00.000Z",
      "2026-12-12T18:00:00.000Z", // 12:00, termina 13:00
    ]);
  });

  it("evita lo ocupado", () => {
    const busy = [{ start: new Date("2026-12-12T16:30:00Z"), end: new Date("2026-12-12T17:30:00Z") }];
    const slots = computeSlots({ from, days: 2, durationMin: 60, rules, busy, timeZone: TZ });
    expect(slots.map((s) => s.toISOString())).toEqual(["2026-12-12T17:30:00.000Z", "2026-12-12T18:00:00.000Z"]);
  });

  it("respeta la anticipación mínima", () => {
    const sat = new Date("2026-12-12T15:30:00Z"); // sábado 9:30 local
    const slots = computeSlots({ from: sat, days: 1, durationMin: 60, rules, busy: [], timeZone: TZ, minNoticeMin: 120 });
    expect(slots[0].toISOString()).toBe("2026-12-12T17:30:00.000Z"); // 11:30
  });
});
