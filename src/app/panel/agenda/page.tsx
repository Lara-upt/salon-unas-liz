// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { findSlots, listAppointments } from "@/lib/booking";
import { calendarEnabled } from "@/lib/calendar";
import { getSettings, listServices } from "@/lib/salon";
import { formatLocal, localDateKey } from "@/lib/time";
import { bookFromPanelAction, cancelAppointmentAction } from "../actions";

export default async function AgendaPage({ searchParams }: PageProps<"/panel/agenda">) {
  const sp = await searchParams;
  const [settings, services] = await Promise.all([getSettings(), listServices()]);
  const tz = settings.timezone;
  const now = new Date();
  const appts = await listAppointments(new Date(now.getTime() - 12 * 3_600_000), new Date(now.getTime() + 14 * 86_400_000));
  const serviceId = typeof sp.servicio === "string" ? sp.servicio : services[0]?.id;
  const { slots } = serviceId ? await findSlots(serviceId, 14) : { slots: [] as Date[] };

  const byDay = new Map<string, typeof appts>();
  for (const a of appts) {
    const k = localDateKey(new Date(a.starts_at), tz);
    byDay.set(k, [...(byDay.get(k) ?? []), a]);
  }
  const time = (iso: string) => new Date(iso).toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit", timeZone: tz });

  return (
    <>
      {!calendarEnabled() && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          Google Calendar aún no está conectado: la agenda usa solo las citas guardadas aquí.
        </p>
      )}
      <section className="card">
        <h2 className="mb-3 font-semibold">Próximas citas</h2>
        {appts.length === 0 && <p className="text-sm text-stone-500">No hay citas en los próximos 14 días.</p>}
        {[...byDay].map(([day, list]) => (
          <div key={day} className="mb-4">
            <h3 className="mb-1 text-sm font-semibold capitalize text-rose-700">
              {new Date(list[0].starts_at).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: tz })}
            </h3>
            <ul className="divide-y divide-rose-50 text-sm">
              {list.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-2 py-2">
                  <span className="w-20 font-medium">{time(a.starts_at)}</span>
                  <span className="flex-1">
                    {a.clients?.name} · {a.services?.name}
                    {a.source === "whatsapp" && <span className="ml-1 text-xs text-emerald-700">(WhatsApp)</span>}
                    {a.status === "done" && <span className="ml-1 text-xs text-stone-500">✓ atendida</span>}
                  </span>
                  {a.status === "booked" && a.clients && (
                    <>
                      <Link className="text-rose-700 underline" href={`/panel/clientas/${a.clients.id}`}>Cobrar</Link>
                      <form action={cancelAppointmentAction}>
                        <input type="hidden" name="id" value={a.id} />
                        <button className="text-stone-500 hover:text-red-600">Cancelar</button>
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
        <form className="mb-3 flex gap-2">
          <select name="servicio" defaultValue={serviceId} className="input">
            {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.duration_min} min)</option>)}
          </select>
          <button className="btn-secondary">Ver horarios</button>
        </form>
        <ActionForm action={bookFromPanelAction} submit="Agendar" className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="serviceId" value={serviceId ?? ""} />
          <div className="sm:col-span-2">
            <label className="label" htmlFor="slot">Horario libre</label>
            <select id="slot" name="slot" className="input" required>
              {slots.slice(0, 80).map((s) => <option key={s.toISOString()} value={s.toISOString()}>{formatLocal(s, tz)}</option>)}
            </select>
          </div>
          <div><label className="label" htmlFor="bname">Nombre</label><input id="bname" name="name" className="input" required /></div>
          <div><label className="label" htmlFor="bphone">WhatsApp</label><input id="bphone" name="phone" inputMode="tel" className="input" required /></div>
        </ActionForm>
      </section>
    </>
  );
}
