import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import { normalizePhone } from "./rules";

// WhatsApp Cloud API (oficial de Meta).
// Dentro de las 24 h después de que la clienta escribe, se puede responder texto libre (gratis).
// Fuera de esa ventana solo se pueden mandar plantillas aprobadas por Meta (con costo por mensaje).

const version = () => process.env.WHATSAPP_API_VERSION ?? "v26.0";

function cfg() {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) throw new Error("Faltan WHATSAPP_TOKEN y WHATSAPP_PHONE_NUMBER_ID.");
  return { token, phoneNumberId };
}

/** Verifica que el webhook realmente viene de Meta (encabezado X-Hub-Signature-256). */
export function verifySignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(header.slice(7));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function post(body: object) {
  const { token, phoneNumberId } = cfg();
  const res = await fetch(`https://graph.facebook.com/${version()}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
  });
  const json = (await res.json()) as { messages?: { id: string }[]; error?: { message: string } };
  if (!res.ok) throw new Error(`WhatsApp: ${json.error?.message ?? res.status}`);
  return json.messages?.[0]?.id ?? null;
}

export async function sendText(to: string, text: string) {
  const id = await post({ to, type: "text", text: { body: text, preview_url: true } });
  await db().from("wa_messages").insert({ phone: normalizePhone(to), direction: "out", body: text, wa_message_id: id });
  return id;
}

/** Envía una plantilla aprobada. `params` llena {{1}}, {{2}}, ... del cuerpo. */
export async function sendTemplate(to: string, name: string, params: string[], logText: string) {
  const id = await post({
    to,
    type: "template",
    template: {
      name,
      language: { code: process.env.WHATSAPP_TEMPLATE_LANG ?? "es_MX" },
      components: [{ type: "body", parameters: params.map((p) => ({ type: "text", text: p })) }],
    },
  });
  await db().from("wa_messages").insert({ phone: normalizePhone(to), direction: "out", body: logText, wa_message_id: id });
  return id;
}

export async function markRead(messageId: string) {
  await post({ status: "read", message_id: messageId }).catch(() => {});
}
