// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import { connection } from "next/server";
import { ActionForm } from "@/components/action-form";
import { PasswordInput } from "@/components/password-input";
import { getAvailability } from "@/lib/booking";
import { getSettings, listServices } from "@/lib/salon";
import { changePasswordAction, saveAvailabilityAction, saveServiceAction, saveSettingsAction } from "../actions";

const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export default async function SettingsPage() {
  await connection();
  const [settings, rules, services] = await Promise.all([getSettings(), getAvailability(), listServices(false)]);

  return (
    <>
      <section className="card">
        <h2 className="mb-1 font-semibold">Horario de atención</h2>
        <p className="mb-3 text-sm text-neutral-600">Este es el horario que el asistente de WhatsApp ofrece a las clientas, a cualquier hora que escriban. Solo agenda en espacios libres de este horario. Para bloquear un día suelto, ponlo como evento en tu Google Calendar.</p>
        <ActionForm action={saveAvailabilityAction} submit="Guardar horario">
          {DAYS.map((name, d) => {
            const r = rules.find((x) => x.weekday === d);
            return (
              <div key={d} className="flex items-center gap-2 text-sm">
                <label className="flex w-32 items-center gap-2"><input type="checkbox" name={`on_${d}`} defaultChecked={!!r} />{name}</label>
                <input type="time" name={`start_${d}`} defaultValue={r?.start_time.slice(0, 5) ?? "10:00"} className="input w-28" />
                <span>a</span>
                <input type="time" name={`end_${d}`} defaultValue={r?.end_time.slice(0, 5) ?? "19:00"} className="input w-28" />
              </div>
            );
          })}
        </ActionForm>
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Salón y programa de lealtad</h2>
        <ActionForm action={saveSettingsAction} submit="Guardar" className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label className="label" htmlFor="sn">Nombre del salón</label>
            <input id="sn" name="salonName" defaultValue={settings.salonName} maxLength={60} className="input" required />
          </div>
          <div className="sm:col-span-3">
            <label className="label" htmlFor="wa">WhatsApp del salón (10 dígitos)</label>
            <input id="wa" name="whatsappPhone" inputMode="tel" defaultValue={settings.whatsappPhone?.slice(2) ?? ""} className="input" placeholder="81 1234 5678" />
            <p className="mt-1 text-xs text-neutral-600">Las clientas verán un botón “Escríbenos por WhatsApp” en su tarjeta, en el registro y en las gift cards.</p>
          </div>
          <div><label className="label" htmlFor="cp">Cashback (%)</label><input id="cp" name="cashbackPercent" type="number" step="0.5" defaultValue={settings.cashbackPercent} className="input" /></div>
          <div><label className="label" htmlFor="cm">Vence en (meses)</label><input id="cm" name="cashbackMonths" type="number" defaultValue={settings.cashbackExpiryMonths} className="input" /></div>
          <div><label className="label" htmlFor="lt">Cita gratis número</label><input id="lt" name="loyaltyTarget" type="number" defaultValue={settings.loyaltyTarget} className="input" /></div>
          <div><label className="label" htmlFor="mt">Manicura gratis número</label><input id="mt" name="manicureTarget" type="number" min={2} max={20} defaultValue={settings.manicureTarget} className="input" /></div>
          <div><label className="label" htmlFor="pt">Pedicura gratis número</label><input id="pt" name="pedicureTarget" type="number" min={2} max={20} defaultValue={settings.pedicureTarget} className="input" /></div>
        </ActionForm>
      </section>

      <section className="card lg:col-span-2">
        <h2 className="mb-3 font-semibold">Servicios</h2>
        <div className="flex flex-col gap-4">
          {[...services, null].map((s) => (
            <ActionForm key={s?.id ?? "new"} action={saveServiceAction} submit={s ? "Guardar" : "Agregar servicio"} className="grid items-end gap-2 border-b border-beige/40 pb-4 sm:grid-cols-6">
              <input type="hidden" name="id" value={s?.id ?? ""} />
              <div className="sm:col-span-2"><label className="label">Nombre</label><input name="name" defaultValue={s?.name} className="input" /></div>
              <div><label className="label">Precio ($)</label><input name="price" inputMode="decimal" defaultValue={s ? s.price_cents / 100 : ""} className="input" /></div>
              <div><label className="label">Minutos</label><input name="duration" type="number" defaultValue={s?.duration_min ?? 60} className="input" /></div>
              <div><label className="label">Recordar a los (días)</label><input name="maintenance" type="number" defaultValue={s?.maintenance_days ?? ""} className="input" /></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={s?.active ?? true} />Activo</label>
            </ActionForm>
          ))}
        </div>
      </section>
      <section className="card">
        <h2 className="mb-1 font-semibold">Cambiar contraseña del panel</h2>
        <p className="mb-3 text-sm text-neutral-600">Mínimo 8 caracteres. Al cambiarla se cierra la sesión en los demás celulares y computadoras.</p>
        <ActionForm action={changePasswordAction} submit="Cambiar contraseña" className="grid gap-3 sm:max-w-sm">
          <div><label className="label" htmlFor="pw-current">Contraseña actual</label><PasswordInput id="pw-current" name="current" autoComplete="current-password" required className="input" /></div>
          <div><label className="label" htmlFor="pw-next">Contraseña nueva</label><PasswordInput id="pw-next" name="next" autoComplete="new-password" minLength={8} required className="input" /></div>
          <div><label className="label" htmlFor="pw-confirm">Repite la contraseña nueva</label><PasswordInput id="pw-confirm" name="confirm" autoComplete="new-password" minLength={8} required className="input" /></div>
        </ActionForm>
      </section>
    </>
  );
}
