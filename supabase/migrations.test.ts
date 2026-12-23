// Prueba el esquema y la función register_visit en un Postgres en memoria.
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

let pg: PGlite;
let clientId: string;

beforeAll(async () => {
  pg = new PGlite({ extensions: { pgcrypto } });
  const dir = join(__dirname, "migrations");
  for (const f of readdirSync(dir).sort()) {
    await pg.exec(readFileSync(join(dir, f), "utf8"));
  }
  const r = await pg.query<{ id: string }>(
    "insert into clients (name, phone) values ('Ana', '528112345678') returning id",
  );
  clientId = r.rows[0].id;
});

const visit = (over: Record<string, unknown> = {}) => ({
  client_id: clientId,
  service_id: "",
  appointment_id: "",
  expected_stamps: 0,
  price_cents: 30000,
  paid_cents: 30000,
  gift_card_id: "",
  gift_card_used_cents: 0,
  cashback_used_cents: 0,
  cashback_consumption: [],
  cashback_earned_cents: 1500,
  cashback_expires_at: "2027-06-11T00:00:00Z",
  is_free_loyalty: false,
  new_loyalty_stamps: 1,
  ...over,
});

describe("register_visit", () => {
  it("registra visita, cashback y sello", async () => {
    await pg.query("select register_visit($1)", [visit()]);
    const c = await pg.query<{ loyalty_stamps: number; card_token: string }>(
      "select loyalty_stamps, card_token from clients where id = $1",
      [clientId],
    );
    expect(c.rows[0].loyalty_stamps).toBe(1);
    expect(c.rows[0].card_token).toMatch(/^[a-f0-9]{24}$/);
    const lots = await pg.query<{ remaining_cents: number }>("select remaining_cents from cashback_lots");
    expect(lots.rows.map((r) => r.remaining_cents)).toEqual([1500]);
  });

  it("rechaza si los sellos cambiaron (doble registro)", async () => {
    await expect(pg.query("select register_visit($1)", [visit({ expected_stamps: 0 })])).rejects.toThrow(
      /sellos cambiaron/,
    );
  });

  it("consume cashback y no deja usar de más", async () => {
    const lot = (await pg.query<{ id: string }>("select id from cashback_lots")).rows[0].id;
    await expect(
      pg.query("select register_visit($1)", [
        visit({ expected_stamps: 1, cashback_consumption: [{ lotId: lot, amountCents: 99999 }] }),
      ]),
    ).rejects.toThrow(/insuficiente/);
    // La transacción se revierte: sigue en 1 sello.
    const s = await pg.query<{ loyalty_stamps: number }>("select loyalty_stamps from clients");
    expect(s.rows[0].loyalty_stamps).toBe(1);

    await pg.query("select register_visit($1)", [
      visit({ expected_stamps: 1, new_loyalty_stamps: 2, cashback_used_cents: 1000, cashback_consumption: [{ lotId: lot, amountCents: 1000 }] }),
    ]);
    const r = await pg.query<{ remaining_cents: number }>("select remaining_cents from cashback_lots where id = $1", [lot]);
    expect(r.rows[0].remaining_cents).toBe(500);
  });

  it("descuenta gift card y la marca como usada", async () => {
    const g = await pg.query<{ id: string }>(
      "insert into gift_cards (code, amount_cents, balance_cents, buyer_name, recipient_name, expires_at) values ('LIZ-AAAA-BBBB', 30000, 30000, 'Sofía', 'Mari', now() + interval '1 year') returning id",
    );
    const id = g.rows[0].id;
    await pg.query("select register_visit($1)", [
      visit({ expected_stamps: 2, new_loyalty_stamps: 3, gift_card_id: id, gift_card_used_cents: 30000, paid_cents: 0, cashback_earned_cents: 0 }),
    ]);
    const r = await pg.query<{ status: string; balance_cents: number }>("select status, balance_cents from gift_cards where id = $1", [id]);
    expect(r.rows[0]).toEqual({ status: "redeemed", balance_cents: 0 });
    await expect(
      pg.query("select register_visit($1)", [
        visit({ expected_stamps: 3, new_loyalty_stamps: 4, gift_card_id: id, gift_card_used_cents: 100 }),
      ]),
    ).rejects.toThrow(/gift card/);
  });
});

describe("citas", () => {
  it("no permite empalmes de citas activas", async () => {
    const s = (await pg.query<{ id: string }>("select id from services limit 1")).rows[0].id;
    const ins = (a: string, b: string, status = "booked") =>
      pg.query("insert into appointments (client_id, service_id, starts_at, ends_at, status) values ($1,$2,$3,$4,$5)", [clientId, s, a, b, status]);
    await ins("2027-01-02T16:00:00Z", "2027-01-02T17:00:00Z");
    await expect(ins("2027-01-02T16:30:00Z", "2027-01-02T17:30:00Z")).rejects.toThrow(/no_overlap/);
    await ins("2027-01-02T17:00:00Z", "2027-01-02T18:00:00Z"); // justo al terminar, sí
    await ins("2027-01-02T16:30:00Z", "2027-01-02T17:30:00Z", "cancelled"); // canceladas no cuentan
  });
});

describe("cumpleaños", () => {
  it("guarda cumpleaños y origen", async () => {
    await pg.query("update clients set birthday = '1995-03-14', source = 'qr' where id = $1", [clientId]);
    const r = await pg.query<{ source: string }>("select source from clients where extract(month from birthday) = 3");
    expect(r.rows[0].source).toBe("qr");
  });
});

describe("notas y regalos", () => {
  it("permite gift cards sin monto y con descripción", async () => {
    await pg.query(
      "insert into gift_cards (code, amount_cents, balance_cents, buyer_name, recipient_name, description, expires_at) values ('LIZ-CCCC-DDDD', 0, 0, 'Ana', 'Sofi', 'Gelish + pedicura', now() + interval '3 months')",
    );
    await pg.query("update visits set notes = 'Gelish rosa con decoración' where id = (select id from visits limit 1)");
  });
});

describe("citas a mano", () => {
  it("permite cita sin servicio de la lista, con descripción", async () => {
    await pg.query(
      "insert into appointments (client_id, description, starts_at, ends_at) values ($1, 'Acrílicas french', '2027-02-01T16:00:00Z', '2027-02-01T18:00:00Z')",
      [clientId],
    );
  });
});

describe("tarjeta de manicura", () => {
  it("suma sellos, canjea la gratis y marca la cita como atendida", async () => {
    const r = await pg.query<{ id: string }>("insert into clients (name, phone) values ('Mani', '528100000001') returning id");
    const id = r.rows[0].id;
    const a = await pg.query<{ id: string }>(
      "insert into appointments (client_id, description, starts_at, ends_at) values ($1, 'Manicura', '2027-03-01T16:00:00Z', '2027-03-01T17:00:00Z') returning id",
      [id],
    );
    const first = await pg.query<{ r: { free: boolean; stamps: number } }>("select stamp_manicure($1, $2) as r", [id, a.rows[0].id]);
    expect(first.rows[0].r).toMatchObject({ free: false, stamps: 1, target: 6 });
    const st = await pg.query<{ status: string }>("select status from appointments where id = $1", [a.rows[0].id]);
    expect(st.rows[0].status).toBe("done");
    for (let i = 0; i < 4; i++) await pg.query("select stamp_manicure($1)", [id]);
    const free = await pg.query<{ r: { free: boolean; stamps: number } }>("select stamp_manicure($1) as r", [id]);
    expect(free.rows[0].r).toMatchObject({ free: true, stamps: 0 });
  });
});

describe("tarjetas de manicura y pedicura", () => {
  it("lleva cada tarjeta por separado", async () => {
    const r = await pg.query<{ id: string }>("insert into clients (name, phone) values ('Pedi', '528100000002') returning id");
    const id = r.rows[0].id;
    await pg.query("select stamp_card($1, 'pedicure')", [id]);
    await pg.query("select stamp_card($1, 'pedicure')", [id]);
    await pg.query("select stamp_card($1, 'manicure')", [id]);
    const c = await pg.query<{ manicure_stamps: number; pedicure_stamps: number }>("select manicure_stamps, pedicure_stamps from clients where id = $1", [id]);
    expect(c.rows[0]).toEqual({ manicure_stamps: 1, pedicure_stamps: 2 });
    await expect(pg.query("select stamp_card($1, 'otra')", [id])).rejects.toThrow();
    const h = await pg.query<{ kind: string; action: string }>("select kind, action from stamp_events where client_id = $1", [id]);
    expect(h.rows).toHaveLength(3);
  });

  it("anota los canjes en el historial", async () => {
    const r = await pg.query<{ id: string }>("insert into clients (name, phone) values ('Hist', '528100000003') returning id");
    const id = r.rows[0].id;
    for (let i = 0; i < 6; i++) await pg.query("select stamp_card($1, 'manicure')", [id]);
    const h = await pg.query<{ action: string; stamps_after: number }>(
      "select action, stamps_after from stamp_events where client_id = $1 order by created_at, stamps_after",
      [id],
    );
    expect(h.rows.filter((e) => e.action === "stamp")).toHaveLength(5);
    expect(h.rows.filter((e) => e.action === "redeem")).toEqual([{ action: "redeem", stamps_after: 0 }]);
  });
});
