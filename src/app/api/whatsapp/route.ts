import { after, type NextRequest } from "next/server";
import { replyTo } from "@/lib/assistant";
import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/rules";
import { markRead, sendText, verifySignature } from "@/lib/whatsapp";

// Damos tiempo a que el asistente termine de responder después del 200.
export const maxDuration = 60;

// Meta llama a GET una sola vez para verificar el webhook.
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  if (p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(p.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

type WaMessage = { from: string; id: string; type: string; text?: { body: string } };
type WaPayload = {
  entry?: { changes?: { value?: { messages?: WaMessage[]; contacts?: { profile?: { name?: string } }[] } }[] }[];
};

const OPT_OUT = /^\s*(baja|stop|no recordatorios)\s*$/i;

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-hub-signature-256"))) {
    return new Response("Invalid signature", { status: 401 });
  }
  const payload = JSON.parse(raw) as WaPayload;

  // Respondemos 200 de inmediato y procesamos después, para que Meta no reintente.
  after(async () => {
    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value;
        for (const msg of value?.messages ?? []) {
          await handleMessage(msg, value?.contacts?.[0]?.profile?.name).catch((e) =>
            console.error("Error atendiendo mensaje de WhatsApp", e),
          );
        }
      }
    }
  });
  return new Response("ok", { status: 200 });
}

async function handleMessage(msg: WaMessage, profileName?: string) {
  const phone = normalizePhone(msg.from);
  const body = msg.type === "text" ? (msg.text?.body ?? "").slice(0, 2000) : `[${msg.type}]`;

  // El id único evita contestar dos veces si Meta reenvía el mismo mensaje.
  const { error } = await db().from("wa_messages").insert({ phone, direction: "in", body, wa_message_id: msg.id });
  if (error) {
    if (error.message.includes("duplicate")) return;
    throw new Error(error.message);
  }
  await markRead(msg.id);

  if (msg.type !== "text") {
    await sendText(msg.from, "¡Gracias! 💅 Por ahora solo puedo leer mensajes de texto. ¿Me escribes lo que necesitas?");
    return;
  }
  if (OPT_OUT.test(body)) {
    await db().from("clients").update({ reminders_opt_out: true }).eq("phone", phone);
    await sendText(msg.from, "Listo, ya no te enviaremos recordatorios. Si cambias de opinión, escríbenos. 💅");
    return;
  }

  const reply = await replyTo(phone, profileName);
  if (reply) await sendText(msg.from, reply);
}
