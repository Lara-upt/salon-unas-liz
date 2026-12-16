// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { WaButton } from "@/components/wa-button";
import { appointmentReminderMessage } from "@/lib/messages";
import { formatLocal } from "@/lib/time";
import { listAppointments } from "@/lib/booking";
import { calendarEnabled } from "@/lib/calendar";
import { getSettings } from "@/lib/salon";
import { localDateKey } from "@/lib/time";
import { bookFromPanelAction, cancelAppointmentAction, stampFromAgendaAction } from "../actions";

export default async function AgendaPage({ searchParams }: PageProps<"/panel/agenda">) {
  await searchParams;
  const settings = await getSettings();
  const tz = settings.timezone;
  const now = new Date();
  const appts = await listAppointments(new Date(now.getTime() - 12 * 3_600_000), new Date(now.getTime() + 14 * 86_400_000));
  const today = localDateKey(now, tz);

  const byDay = new Map<string, typeof appts>();
  for (const a of appts) {
    const k = localDateKey(new Date(a.starts_at), tz);
    byDay.set(k, [...(byDay.get(k) ?? []), a]);
  }
  const time = (iso: string) => new Date(iso).toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit", timeZone: tz });

  return (
    <>
      {!calendarEnabled() && (
        <p className="rounded-xl bg-tarjeta p-3 text-sm text-tinta lg:col-span-2">
          Google Calendar aún no está conectado: la agenda usa solo las citas guardadas aquí.
        </p>
      )}
      <section className="card">
        <h2 className="mb-3 font-semibold">Próximas citas</h2>
        {appts.length === 0 && <p className="text-sm text-neutral-600">No hay citas en los próximos 14 días.</p>}
        {[...byDay].map(([day, list]) => (
          <div key={day} className="mb-4">
            <h3 className="mb-1 text-sm font-semibold capitalize text-tinta">
              {new Date(list[0].starts_at).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: tz })}
            </h3>
            <ul className="divide-y divide-beige/40 text-sm">
              {list.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-2 py-2">
                  <span className="w-20 font-medium">{time(a.starts_at)}</span>
                  <span className="flex-1">
                    {a.clients?.name} · {a.services?.name ?? a.description}
                    {a.source === "whatsapp" && <span className="ml-1 text-xs text-bosque">(WhatsApp)</span>}
                    {a.status === "done" && <span className="ml-1 text-xs text-neutral-600">✓ atendida</span>}
                  </span>
                  {a.status === "booked" && a.clients && (
                    <>
                      <WaButton
                        small
                        phone={a.clients.phone}
                        text={appointmentReminderMessage({
                          name: a.clients.name,
                          salon: settings.salonName,
                          service: a.services?.name ?? a.description ?? "Uñas",
                          when: formatLocal(new Date(a.starts_at), tz),
                        })}
                      >
                        📲 Recordar
                      </WaButton>
                      <form action={stampFromAgendaAction}>
                        <input type="hidden" name="clientId" value={a.clients.id} />
                        <input type="hidden" name="appointmentId" value={a.id} />
                        <button className="rounded-xl bg-tinta px-3 py-1.5 text-xs font-medium text-arena hover:bg-bosque">💅 Sellar manicura</button>
                      </form>
                      <Link className="text-tinta underline" href={`/panel/clientas/${a.clients.id}`}>Cobrar</Link>
                      <form action={cancelAppointmentAction}>
                        <input type="hidden" name="id" value={a.id} />
                        <button className="text-neutral-600 hover:text-red-600">Cancelar</button>
                      </form>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Agendar a mano</h2>
        <ActionForm action={bookFromPanelAction} submit="Agendar" className="grid gap-3 sm:grid-cols-2">
          <div><label className="label" htmlFor="bname">Nombre de la clienta</label><input id="bname" name="name" className="input" required /></div>
          <div><label className="label" htmlFor="bphone">WhatsApp</label><input id="bphone" name="phone" inputMode="tel" className="input" required /></div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="description">Servicio</label>
            <input id="description" name="description" maxLength={200} className="input" placeholder="Ej. Uñas acrílicas con diseño french" required />
          </div>
          <div><label className="label" htmlFor="date">Día</label><input id="date" name="date" type="date" min={today} defaultValue={today} className="input" required /></div>
          <div><label className="label" htmlFor="time">Hora</label><input id="time" name="time" type="time" step={900} defaultValue="10:00" className="input" required /></div>
          <div>
            <label className="label" htmlFor="duration">Duración</label>
            <select id="duration" name="duration" defaultValue="60" className="input">
              {[30, 45, 60, 75, 90, 120, 150, 180].map((m) => (
                <option key={m} value={m}>{m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`}</option>
              ))}
            </select>
          </div>
        </ActionForm>
      </section>
    </>
  );
}
