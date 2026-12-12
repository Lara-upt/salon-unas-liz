import "server-only";
import { db } from "./db";
import type { Client } from "./salon";
import { cardUrl } from "./urls";
import { sendTemplate } from "./whatsapp";

// Plantilla (categoría Utilidad) que la dueña crea en Meta:
//  bienvenida: "¡Hola {{1}}! 💅 Bienvenida a Uñas Liz. Aquí está tu tarjeta de fidelidad con tus sellos y tu cashback: {{2}}"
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
