"use client";

import { ActionForm } from "@/components/action-form";
import { registerVisitAction } from "../../actions";

export function VisitForm({ clientId }: { clientId: string }) {
  return (
    <ActionForm action={registerVisitAction} submit="Registrar visita">
      <input type="hidden" name="clientId" value={clientId} />
      <div>
        <label className="label" htmlFor="notes">Servicio</label>
        <input id="notes" name="notes" maxLength={300} className="input" placeholder="Ej. Gelish rosa nude con 2 uñas decoradas" required />
      </div>
      <div>
        <label className="label" htmlFor="price">Precio cobrado ($)</label>
        <input id="price" name="price" inputMode="decimal" className="input" required />
      </div>
    </ActionForm>
  );
}
