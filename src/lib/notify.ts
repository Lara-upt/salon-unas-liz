import "server-only";
import { db } from "./db";
import type { Client, GiftCard } from "./salon";
import { cardUrl, giftUrl } from "./urls";
import { sendTemplate } from "./whatsapp";

// Plantilla (categoría Utilidad) que la dueña crea en Meta:
//  bienvenida: "¡Hola {{1}}! 💅 Bienvenida a Gossip with Nails. Aquí está tu tarjeta de fidelidad con tus sellos y tu cashback: {{2}}"
export const TEMPLATE_WELCOME = process.env.WA_TEMPLATE_BIENVENIDA ?? "bienvenida";

export const whatsappEnabled = () => Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);

/** Manda por WhatsApp la tarjeta a una clienta nueva. Si WhatsApp no está configurado, no hace nada. */
export async function sendWelcome(client: Client) {
  if (!whatsappEnabled() || client.welcome_sent_at) return;
  try {
    const url = cardUrl(client.card_token);
    await sendTemplate(client.phone, TEMPLATE_WELCOME, [client.name.split(" ")[0], url], `[Bienvenida] Tarjeta: ${url}`);
    await db().from("clients").update({ welcome_sent_at: new Date().toISOString() }).eq("id", client.id);
  } catch (e) {
    console.error("No se pudo enviar la bienvenida", client.id, e);
  }
}

// Plantilla (categoría Utilidad o Marketing) para avisar del regalo:
//  regalo: "¡Hola {{1}}! 🎁 {{2}} te regaló en Gossip with Nails: {{3}}. Válido hasta el {{4}}. Mira tu regalo y agenda aquí: {{5}}"
export const TEMPLATE_GIFT = process.env.WA_TEMPLATE_REGALO ?? "regalo";

/** Envía la gift card por WhatsApp a quien la recibe. Devuelve true si se envió. */
export async function sendGiftCard(g: GiftCard, timezone: string): Promise<boolean> {
  if (!whatsappEnabled() || !g.recipient_phone) return false;
  try {
    const until = new Date(g.expires_at).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: timezone });
    const url = giftUrl(g.code);
    await sendTemplate(
      g.recipient_phone,
      TEMPLATE_GIFT,
      [g.recipient_name.split(" ")[0], g.buyer_name, g.description ?? "un servicio", until, url],
      `[Gift card] ${g.description} de parte de ${g.buyer_name}: ${url}`,
    );
    await db().from("gift_cards").update({ whatsapp_sent_at: new Date().toISOString() }).eq("id", g.id);
    return true;
  } catch (e) {
    console.error("No se pudo enviar la gift card", g.id, e);
    return false;
  }
}
