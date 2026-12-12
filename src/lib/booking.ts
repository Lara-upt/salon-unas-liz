import "server-only";
import { createEvent, deleteEvent, getBusy } from "./calendar";
import { db, must } from "./db";
import { RuleError, formatMoney } from "./rules";
import { getSettings, upsertClient, type Client, type Service } from "./salon";
import { computeSlots, formatLocal, type AvailabilityRule } from "./time";

export type Appointment = {
  id: string;
  client_id: string;
  service_id: string;
  starts_at: string;
  ends_at: string;
  status: "booked" | "done" | "cancelled" | "no_show";
  source: "panel" | "whatsapp";
  google_event_id: string | null;
};

export async function getAvailability(): Promise<AvailabilityRule[]> {
  return must(await db().from("availability").select("weekday, start_time, end_time").order("weekday"));
}

async function getService(id: string): Promise<Service> {
  const s = must(await db().from("services").select("*").eq("id", id).maybeSingle());
  if (!s || !s.active) throw new RuleError("Ese servicio no existe.");
  return s;
}

async function busyBetween(from: Date, to: Date) {
  const [booked, google] = await Promise.all([
    db()
      .from("appointments")
      .select("starts_at, ends_at, google_event_id")
      .eq("status", "booked")
      .lt("starts_at", to.toISOString())
      .gt("ends_at", from.toISOString())
      .then(must),
    getBusy(from, to),
  ]);
  // Las citas que ya están en Google aparecen en ambos lados; no pasa nada si se repiten.
  return [
    ...booked.map((a) => ({ start: new Date(a.starts_at), end: new Date(a.ends_at) })),
    ...google,
  ];
}

export async function findSlots(serviceId: string, days = 7, from = new Date()) {
  const [service, settings, rules] = await Promise.all([getService(serviceId), getSettings(), getAvailability()]);
  const to = new Date(from.getTime() + (days + 1) * 86_400_000);
  const busy = await busyBetween(from, to);
  const slots = computeSlots({ from, days, durationMin: service.duration_min, rules, busy, timeZone: settings.timezone });
  return { service, slots, timezone: settings.timezone };
}

export async function bookAppointment(input: {
  clientName: string;
  phone: string;
  serviceId: string;
  start: Date;
  source: "panel" | "whatsapp";
}) {
  const { service, slots, timezone } = await findSlots(input.serviceId, 60);
  if (!slots.some((s) => s.getTime() === input.start.getTime())) {
    throw new RuleError("Ese horario ya no está disponible.");
  }
  const client = await upsertClient(input.clientName, input.phone, { source: input.source });
  const end = new Date(input.start.getTime() + service.duration_min * 60_000);
  const inserted = await db()
    .from("appointments")
    .insert({ client_id: client.id, service_id: service.id, starts_at: input.start.toISOString(), ends_at: end.toISOString(), source: input.source })
    .select()
    .single();
  if (inserted.error?.message.includes("no_overlap")) throw new RuleError("Ese horario ya no está disponible.");
  const appt = must(inserted) as Appointment;
  try {
    const eventId = await createEvent({
      summary: `💅 ${client.name} · ${service.name}`,
      description: `WhatsApp: +${client.phone}\nPrecio: ${formatMoney(service.price_cents)}\nAgendada desde: ${input.source}`,
      start: input.start,
      end,
    });
    if (eventId) await db().from("appointments").update({ google_event_id: eventId }).eq("id", appt.id);
  } catch (e) {
    console.error("No se pudo crear el evento en Google Calendar", e);
  }
  return { appointment: appt, client, service, when: formatLocal(input.start, timezone) };
}

export async function upcomingForClient(client: Client) {
  return must(
    await db()
      .from("appointments")
      .select("id, starts_at, status, description, services(name)")
      .eq("client_id", client.id)
      .eq("status", "booked")
      .gte("starts_at", new Date().toISOString())
      .order("starts_at"),
  ) as unknown as { id: string; starts_at: string; status: string; description: string | null; services: { name: string } | null }[];
}

export async function cancelAppointment(appointmentId: string, clientId?: string) {
  let q = db().from("appointments").update({ status: "cancelled" }).eq("id", appointmentId).eq("status", "booked");
  if (clientId) q = q.eq("client_id", clientId);
  const rows = must(await q.select("google_event_id")) as { google_event_id: string | null }[];
  if (rows.length === 0) throw new RuleError("No encontré esa cita.");
  if (rows[0].google_event_id) {
    await deleteEvent(rows[0].google_event_id).catch((e) => console.error("No se pudo borrar el evento", e));
  }
}

export async function listAppointments(from: Date, to: Date) {
  return must(
    await db()
      .from("appointments")
      .select("id, starts_at, ends_at, status, source, description, clients(id, name, phone), services(name)")
      .gte("starts_at", from.toISOString())
      .lt("starts_at", to.toISOString())
      .neq("status", "cancelled")
      .order("starts_at"),
  ) as unknown as Array<{
    id: string;
    starts_at: string;
    ends_at: string;
    status: string;
    source: string;
    clients: { id: string; name: string; phone: string } | null;
    description: string | null;
    services: { name: string } | null;
  }>;
}

/**
 * Cita que la manicurista agenda a mano: ella escribe el servicio y elige día, hora y duración.
 * No se limita al horario de atención; solo se evita que se empalme con otra cita.
 */
export async function bookManual(input: {
  clientName: string;
  phone: string;
  description: string;
  start: Date;
  durationMin: number;
}) {
  const description = input.description.trim();
  if (!description) throw new RuleError("Escribe qué servicio se hará.");
  if (!input.clientName.trim()) throw new RuleError("Escribe el nombre de la clienta.");
  if (Number.isNaN(input.start.getTime())) throw new RuleError("Elige el día y la hora.");
  if (input.start.getTime() < Date.now() - 3_600_000) throw new RuleError("Esa fecha ya pasó.");
  const duration = Math.min(Math.max(Math.round(input.durationMin) || 60, 15), 480);
  const end = new Date(input.start.getTime() + duration * 60_000);

  const client = await upsertClient(input.clientName, input.phone, { source: "panel" });
  const inserted = await db()
    .from("appointments")
    .insert({ client_id: client.id, description, starts_at: input.start.toISOString(), ends_at: end.toISOString(), source: "panel" })
    .select()
    .single();
  if (inserted.error?.message.includes("no_overlap")) throw new RuleError("Ya hay otra cita en ese horario.");
  const appt = must(inserted) as Appointment;

  // Avisamos si choca con algo del Google Calendar de la dueña, pero se agenda igual.
  const googleBusy = await getBusy(input.start, end).catch(() => []);
  try {
    const eventId = await createEvent({
      summary: `💅 ${client.name} · ${description}`,
      description: `WhatsApp: +${client.phone}\nAgendada a mano desde el panel`,
      start: input.start,
      end,
    });
    if (eventId) await db().from("appointments").update({ google_event_id: eventId }).eq("id", appt.id);
  } catch (e) {
    console.error("No se pudo crear el evento en Google Calendar", e);
  }
  const { timezone } = await getSettings();
  return { appointment: appt, client, when: formatLocal(input.start, timezone), clashesWithCalendar: googleBusy.length > 0 };
}
