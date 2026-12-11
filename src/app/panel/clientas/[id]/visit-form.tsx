"use client";

import { useState } from "react";
import { ActionForm } from "@/components/action-form";
import { registerVisitAction } from "../../actions";

type Service = { id: string; name: string; price_cents: number };

export function VisitForm({
  clientId,
  services,
  rewardAvailable,
  balanceCents,
}: {
  clientId: string;
  services: Service[];
  rewardAvailable: boolean;
  balanceCents: number;
}) {
  const [price, setPrice] = useState(services[0] ? String(services[0].price_cents / 100) : "");
  const [free, setFree] = useState(false);
  return (
    <ActionForm action={registerVisitAction} submit="Registrar visita">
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
          <option value="">Otro</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="price">Precio ($)</label>
        <input id="price" name="price" inputMode="decimal" className="input" value={price} onChange={(e) => setPrice(e.target.value)} required />
      </div>
      {rewardAvailable && (
        <label className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-amber-900">
          <input type="checkbox" name="useLoyalty" checked={free} onChange={(e) => setFree(e.target.checked)} />
          🎁 Usar su cita gratis de la tarjeta de fidelidad
        </label>
      )}
      {!free && (
        <>
          <div>
            <label className="label" htmlFor="cashback">Usar cashback ($) — tiene ${(balanceCents / 100).toFixed(2)}</label>
            <input id="cashback" name="cashback" inputMode="decimal" className="input" defaultValue="0" />
          </div>
          <div>
            <label className="label" htmlFor="giftCard">Código de gift card (opcional)</label>
            <input id="giftCard" name="giftCard" className="input uppercase" placeholder="LIZ-XXXX-XXXX" />
          </div>
        </>
      )}
    </ActionForm>
  );
}
