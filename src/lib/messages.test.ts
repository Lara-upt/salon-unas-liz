import { describe, expect, it } from "vitest";
import { birthdayMessage, giftMessage, maintenanceMessage, waLink, welcomeMessage } from "./messages";

describe("mensajes de WhatsApp", () => {
  it("bienvenida con nombre de pila y link", () => {
    const m = welcomeMessage({ name: "Ana López", salon: "Uñas Liz", cardUrl: "https://x/t/1", loyaltyTarget: 6, cashbackPercent: 5 });
    expect(m).toContain("¡Hola Ana!");
    expect(m).toContain("Gracias por consentirte");
    expect(m).toContain("https://x/t/1");
  });
  it("mantenimiento corto con link", () => {
    const m = maintenanceMessage({ name: "Ana", salon: "S", service: "Gelish", days: 21, cardUrl: "https://x/m/1", stampsLeft: 1 });
    expect(m).toContain("21 días desde tu gelish");
    expect(m).toContain("https://x/m/1");
    expect(m).not.toContain("sello");
  });
  it("regalo corto: los detalles van en la imagen del link", () => {
    const m = giftMessage({ recipient: "Sofi", buyer: "Ana", salon: "S", description: "Pedicura", until: "1 de marzo", giftUrl: "https://x/r/1", note: "Te quiero" });
    expect(m).toContain("*Ana* te regaló");
    expect(m).toContain("https://x/r/1");
    expect(m).not.toContain("Pedicura");
  });
  it("cumpleaños y link", () => {
    expect(birthdayMessage({ name: "Ana", salon: "S" })).toContain("Feliz cumpleaños, Ana");
    expect(waLink("528112345678", "hola mundo 💅")).toBe("https://api.whatsapp.com/send?phone=528112345678&text=hola%20mundo%20%F0%9F%92%85");
  });
});
