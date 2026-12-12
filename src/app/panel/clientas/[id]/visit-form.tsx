"use client";

import { useState } from "react";
import { ActionForm } from "@/components/action-form";
import { registerVisitAction } from "../../actions";

type Service = { id: string; name: string; price_cents: number };

export function VisitForm({
  clientId,
  services,
  rewardAvailable,
}: {
  clientId: string;
  services: Service[];
  rewardAvailable: boolean;
}) {
  const [price, setPrice] = useState(services[0] ? String(services[0].price_cents / 100) : "");
  const [free, setFree] = useState(false);
  return (
    <ActionForm action={registerVisitAction} submit="Registrar visita y sumar sello">
      <input type="hidden" name="clientId" value={clientId} />
      <div>
        <label className="label" htmlFor="serviceId">Servicio</label>
        <select
          id="serviceId"
          name="serviceId"
          className="input"
          onChange={(e) => {
            const s = services.find((x) => x.id === e.target.value);
            if (s) setPrice(String(s.price_cents / 100));
          }}
        >
          {services.map((s) => (
            <option key={s.id} value={s.id}>{s.name} (${s.price_cents / 100})</option>
          ))}
          <option value="">Otro (lo escribo abajo)</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="notes">¿Qué se le hizo?</label>
        <textarea id="notes" name="notes" rows={2} maxLength={500} className="input" placeholder="Ej. Gelish rosa nude con 2 uñas decoradas y retiro de acrílico" />
      </div>
      {!free && (
        <div>
          <label className="label" htmlFor="price">Precio cobrado ($)</label>
          <input id="price" name="price" inputMode="decimal" className="input" value={price} onChange={(e) => setPrice(e.target.value)} required />
        </div>
      )}
      {free && <input type="hidden" name="price" value={price || "0"} />}
      {rewardAvailable && (
        <label className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-amber-900">
          <input type="checkbox" name="useLoyalty" checked={free} onChange={(e) => setFree(e.target.checked)} />
          🎁 Esta es su cita gratis de la tarjeta de fidelidad
        </label>
      )}
    </ActionForm>
  );
}
