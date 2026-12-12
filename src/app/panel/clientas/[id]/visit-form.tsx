"use client";

import { useState } from "react";
import { ActionForm } from "@/components/action-form";
import { registerVisitAction } from "../../actions";

export function VisitForm({ clientId, rewardAvailable }: { clientId: string; rewardAvailable: boolean }) {
  const [free, setFree] = useState(false);
  return (
    <ActionForm action={registerVisitAction} submit="Registrar visita y sumar sello">
      <input type="hidden" name="clientId" value={clientId} />
      <div>
        <label className="label" htmlFor="notes">Servicio</label>
        <input id="notes" name="notes" maxLength={300} className="input" placeholder="Ej. Gelish rosa nude con 2 uñas decoradas" required />
      </div>
      {free ? (
        <input type="hidden" name="price" value="0" />
      ) : (
        <div>
          <label className="label" htmlFor="price">Precio cobrado ($)</label>
          <input id="price" name="price" inputMode="decimal" className="input" required />
        </div>
      )}
      {rewardAvailable && (
        <label className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-amber-900">
          <input type="checkbox" name="useLoyalty" checked={free} onChange={(e) => setFree(e.target.checked)} />
          🎁 Esta es su cita gratis de la tarjeta de fidelidad
        </label>
      )}
    </ActionForm>
  );
}
