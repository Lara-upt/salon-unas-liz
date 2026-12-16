// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import { connection } from "next/server";
import { ActionForm } from "@/components/action-form";
import { getSettings } from "@/lib/salon";
import { localDateKey } from "@/lib/time";
import { bookFromPanelAction } from "../actions";

export default async function AgendaPage() {
  await connection();
  const settings = await getSettings();
  const today = localDateKey(new Date(), settings.timezone);

  return (
    <>
      <section className="card lg:col-span-2 lg:mx-auto lg:w-full lg:max-w-2xl">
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
        </ActionForm>
      </section>
    </>
  );
}
