import "server-only";
import { JWT } from "google-auth-library";
import type { Interval } from "./time";

// Google Calendar con una "cuenta de servicio": la dueña comparte su calendario con el
// correo de la cuenta de servicio (permiso "Hacer cambios en eventos") y listo.
// Si no está configurado, la agenda funciona solo con las citas guardadas en la app.

const BASE = "https://www.googleapis.com/calendar/v3";
let jwt: JWT | null = null;

function config() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const calendarId = process.env.GOOGLE_CALENDAR_ID;
  if (!email || !key || !calendarId) return null;
  jwt ??= new JWT({ email, key, scopes: ["https://www.googleapis.com/auth/calendar"] });
  return { client: jwt, calendarId };
}

export const calendarEnabled = () => config() !== null;

/** Bloques ocupados del calendario de la dueña (citas, días libres, pendientes personales). */
export async function getBusy(from: Date, to: Date): Promise<Interval[]> {
  const c = config();
  if (!c) return [];
  const res = await c.client.request<{ calendars: Record<string, { busy: { start: string; end: string }[] }> }>({
    url: `${BASE}/freeBusy`,
    method: "POST",
    data: { timeMin: from.toISOString(), timeMax: to.toISOString(), items: [{ id: c.calendarId }] },
  });
  return (res.data.calendars[c.calendarId]?.busy ?? []).map((b) => ({ start: new Date(b.start), end: new Date(b.end) }));
}

export async function createEvent(e: { summary: string; description: string; start: Date; end: Date }) {
  const c = config();
  if (!c) return null;
  const res = await c.client.request<{ id: string }>({
    url: `${BASE}/calendars/${encodeURIComponent(c.calendarId)}/events`,
    method: "POST",
    data: {
      summary: e.summary,
      description: e.description,
      start: { dateTime: e.start.toISOString() },
      end: { dateTime: e.end.toISOString() },
    },
  });
  return res.data.id;
}

export async function deleteEvent(eventId: string) {
  const c = config();
  if (!c) return;
  await c.client.request({
    url: `${BASE}/calendars/${encodeURIComponent(c.calendarId)}/events/${encodeURIComponent(eventId)}`,
    method: "DELETE",
  });
}
