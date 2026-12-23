// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import { connection } from "next/server";
import { ActionForm } from "@/components/action-form";
import { PasswordInput } from "@/components/password-input";
import { getSettings } from "@/lib/salon";
import { changePasswordAction, saveSettingsAction } from "../actions";

export default async function SettingsPage() {
  await connection();
  const settings = await getSettings();

  return (
    <>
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
          <input type="hidden" name="loyaltyTarget" value={settings.loyaltyTarget} />
          <div><label className="label" htmlFor="mt">Manicura gratis al sello número</label><input id="mt" name="manicureTarget" type="number" min={2} max={20} defaultValue={settings.manicureTarget} className="input" /></div>
          <div><label className="label" htmlFor="pt">Pedicura gratis al sello número</label><input id="pt" name="pedicureTarget" type="number" min={2} max={20} defaultValue={settings.pedicureTarget} className="input" /></div>
        </ActionForm>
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
