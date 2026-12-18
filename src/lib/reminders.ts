import "server-only";
import { db, must } from "./db";
import { isBirthdayToday } from "./rules";
import { getSettings } from "./salon";
import { formatLocal, localDateKey, zonedParts, zonedToUtc } from "./time";
import { sendTemplate } from "./whatsapp";

// Plantillas que la dueña debe crear y que Meta debe aprobar (categoría "Utilidad"):
//  recordatorio_cita:          "Hola {{1}} 💅 Te recordamos tu cita de {{2}} el {{3}} en Gossip with Nails. Si no puedes venir, respóndenos por aquí."
//  recordatorio_mantenimiento: "Hola {{1}} 💅 Ya toca el mantenimiento de tu {{2}}. Respóndenos para agendar tu cita. Para no recibir recordatorios escribe BAJA."
export const TEMPLATE_APPOINTMENT = process.env.WA_TEMPLATE_CITA ?? "recordatorio_cita";
//  feliz_cumpleanos:           "¡Feliz cumpleaños, {{1}}! 🎂💅 Todo el equipo de Gossip with Nails te desea un día precioso. Te esperamos para consentirte."
export const TEMPLATE_BIRTHDAY = process.env.WA_TEMPLATE_CUMPLEANOS ?? "feliz_cumpleanos";
export const TEMPLATE_MAINTENANCE = process.env.WA_TEMPLATE_MANTENIMIENTO ?? "recordatorio_mantenimiento";

const DEFAULT_MAINTENANCE_DAYS = Number(process.env.MANTENIMIENTO_DIAS ?? 21);
const firstName = (n: string) => n.trim().split(/\s+/)[0];

/** Recordatorio de las citas de mañana. */
export async function sendAppointmentReminders(now = new Date()) {
  const { timezone } = await getSettings();
  const p = zonedParts(now, timezone);
  const start = zonedToUtc(p.year, p.month, p.day + 1, 0, 0, timezone);
  const end = zonedToUtc(p.year, p.month, p.day + 2, 0, 0, timezone);
  const appts = must(
    await db()
      .from("appointments")
      .select("id, starts_at, description, clients(name, phone), services(name)")
      .eq("status", "booked")
      .is("reminder_sent_at", null)
      .gte("starts_at", start.toISOString())
      .lt("starts_at", end.toISOString()),
  ) as unknown as { id: string; starts_at: string; description: string | null; clients: { name: string; phone: string }; services: { name: string } | null }[];

  let sent = 0;
  for (const a of appts) {
    const when = formatLocal(new Date(a.starts_at), timezone);
    const what = a.services?.name ?? a.description ?? "uñas";
    try {
      await sendTemplate(a.clients.phone, TEMPLATE_APPOINTMENT, [firstName(a.clients.name), what, when],
        `[Recordatorio] Cita de ${what} el ${when}`);
      await db().from("appointments").update({ reminder_sent_at: new Date().toISOString() }).eq("id", a.id);
      sent++;
    } catch (e) {
      console.error("Recordatorio de cita falló", a.id, e);
    }
  }
  return sent;
}

/** Recordatorio de mantenimiento: cuando pasan los días del servicio y no tiene cita próxima. */
export async function sendMaintenanceReminders(now = new Date()) {
  const { timezone } = await getSettings();
  const visits = must(
    await db()
      .from("visits")
      .select("id, client_id, created_at, notes, services(name, maintenance_days), clients(name, phone, reminders_opt_out)")
      .is("maintenance_reminder_sent_at", null)
      .gte("created_at", new Date(now.getTime() - 120 * 86_400_000).toISOString())
      .order("created_at", { ascending: false }),
  ) as unknown as {
    id: string;
    client_id: string;
    created_at: string;
    notes: string | null;
    services: { name: string; maintenance_days: number | null } | null;
    clients: { name: string; phone: string; reminders_opt_out: boolean };
  }[];

  // Solo cuenta la visita más reciente de cada clienta.
  const latest = new Map<string, (typeof visits)[number]>();
  for (const v of visits) if (!latest.has(v.client_id)) latest.set(v.client_id, v);

  const today = localDateKey(now, timezone);
  let sent = 0;
  for (const v of latest.values()) {
    // Si la visita no trae servicio de la lista (se escribió libre), se recuerda a los 21 días.
    const days = v.services ? v.services.maintenance_days : DEFAULT_MAINTENANCE_DAYS;
    const what = v.services?.name ?? v.notes ?? "uñas";
    if (!days || v.clients.reminders_opt_out) continue;
    const due = localDateKey(new Date(new Date(v.created_at).getTime() + days * 86_400_000), timezone);
    if (due > today) continue;

    const newer = must(
      await db().from("visits").select("id").eq("client_id", v.client_id).gt("created_at", v.created_at).limit(1),
    ) as unknown[];
    const upcoming = must(
      await db().from("appointments").select("id").eq("client_id", v.client_id).eq("status", "booked").gte("starts_at", now.toISOString()).limit(1),
    ) as unknown[];
    if (newer.length || upcoming.length) {
      await db().from("visits").update({ maintenance_reminder_sent_at: now.toISOString() }).eq("id", v.id);
      continue;
    }
    try {
      await sendTemplate(v.clients.phone, TEMPLATE_MAINTENANCE, [firstName(v.clients.name), what],
        `[Recordatorio] Mantenimiento de ${what}`);
      await db().from("visits").update({ maintenance_reminder_sent_at: new Date().toISOString() }).eq("id", v.id);
      sent++;
    } catch (e) {
      console.error("Recordatorio de mantenimiento falló", v.id, e);
    }
  }
  return sent;
}

/** Felicitación de cumpleaños, una vez al año. */
export async function sendBirthdayGreetings(now = new Date()) {
  const { timezone } = await getSettings();
  const today = localDateKey(now, timezone);
  const year = Number(today.slice(0, 4));
  const clients = must(
    await db().from("clients").select("id, name, phone, birthday, birthday_greeted_year, reminders_opt_out").not("birthday", "is", null),
  ) as { id: string; name: string; phone: string; birthday: string; birthday_greeted_year: number | null; reminders_opt_out: boolean }[];

  let sent = 0;
  for (const c of clients) {
    if (c.reminders_opt_out || c.birthday_greeted_year === year || !isBirthdayToday(c.birthday, today)) continue;
    try {
      await sendTemplate(c.phone, TEMPLATE_BIRTHDAY, [firstName(c.name)], "[Cumpleaños] Felicitación enviada");
      await db().from("clients").update({ birthday_greeted_year: year }).eq("id", c.id);
      sent++;
    } catch (e) {
      console.error("Felicitación de cumpleaños falló", c.id, e);
    }
  }
  return sent;
}
