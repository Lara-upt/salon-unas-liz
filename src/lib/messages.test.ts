import { describe, expect, it } from "vitest";
import { birthdayMessage, giftMessage, maintenanceMessage, waLink, welcomeMessage } from "./messages";

describe("mensajes de WhatsApp", () => {
  it("bienvenida con nombre de pila y link", () => {
    const m = welcomeMessage({ name: "Ana López", salon: "Uñas Liz", cardUrl: "https://x/t/1", loyaltyTarget: 6, cashbackPercent: 5 });
    expect(m).toContain("¡Hola Ana!");
    expect(m).toContain("número 6 es *GRATIS*");
    expect(m).toContain("https://x/t/1");
  });
  it("mantenimiento cuenta sellos", () => {
    expect(maintenanceMessage({ name: "Ana", salon: "S", service: "Gelish", days: 21, cardUrl: "u", stampsLeft: 1 })).toContain("falta solo 1 visita");
    expect(maintenanceMessage({ name: "Ana", salon: "S", service: "Gelish", days: 21, cardUrl: "u", stampsLeft: 0 })).toContain("próxima cita es GRATIS");
  });
  it("regalo incluye nota opcional", () => {
    expect(giftMessage({ recipient: "Sofi", buyer: "Ana", salon: "S", description: "Pedicura", until: "1 de marzo", giftUrl: "g", note: "Te quiero" })).toContain('💌 "Te quiero"');
    expect(giftMessage({ recipient: "Sofi", buyer: "Ana", salon: "S", description: "Pedicura", until: "1 de marzo", giftUrl: "g" })).not.toContain("💌");
  });
  it("cumpleaños y link", () => {
    expect(birthdayMessage({ name: "Ana", salon: "S" })).toContain("Feliz cumpleaños, Ana");
    expect(waLink("528112345678", "hola mundo")).toBe("https://wa.me/528112345678?text=hola%20mundo");
  });
});
