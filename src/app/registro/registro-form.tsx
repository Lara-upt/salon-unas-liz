"use client";

import { useActionState } from "react";
import { registrarClienta } from "./actions";

export function RegistroForm() {
  const [state, action, pending] = useActionState(registrarClienta, null);
  return (
    <form action={action} className="card flex flex-col gap-4">
      <div>
        <label className="label" htmlFor="name">Tu nombre</label>
        <input id="name" name="name" className="input" autoComplete="name" required />
      </div>
      <div>
        <label className="label" htmlFor="phone">Tu WhatsApp (10 dígitos)</label>
        <input id="phone" name="phone" inputMode="tel" autoComplete="tel" className="input" placeholder="81 1234 5678" required />
      </div>
      <div>
        <label className="label" htmlFor="birthday">Tu cumpleaños 🎂</label>
        <input id="birthday" name="birthday" type="date" className="input" required />
        <p className="mt-1 text-xs text-stone-500">Para mandarte una sorpresa en tu día.</p>
      </div>
      <label className="flex items-start gap-2 text-xs text-stone-600">
        <input type="checkbox" name="privacy" required className="mt-0.5" />
        <span>
          Acepto el{" "}
          <a href="/privacidad" target="_blank" className="text-rose-700 underline">aviso de privacidad</a>. Usaremos mis datos
          para mi tarjeta de fidelidad, mis citas y recordatorios por WhatsApp (puedo darme de baja escribiendo BAJA).
        </span>
      </label>
      {state?.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state?.info && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{state.info}</p>}
      <button className="btn" disabled={pending}>{pending ? "Un momento…" : "Ver mi tarjeta"}</button>
    </form>
  );
}
