// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { listClients } from "@/lib/salon";
import { createClientAction } from "./actions";

export default async function ClientsPage({ searchParams }: PageProps<"/panel">) {
  const q = (await searchParams).q;
  const search = typeof q === "string" ? q : "";
  const clients = await listClients(search);
  return (
    <>
      <section className="card">
        <h2 className="mb-3 font-semibold">Nueva clienta</h2>
        <ActionForm action={createClientAction} submit="Guardar y abrir" className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div><label className="label" htmlFor="name">Nombre</label><input id="name" name="name" className="input" required /></div>
          <div><label className="label" htmlFor="phone">WhatsApp (10 dígitos)</label><input id="phone" name="phone" inputMode="tel" className="input" required /></div>
        </ActionForm>
      </section>

      <section className="card">
        <form className="mb-4 flex gap-2">
          <input name="q" defaultValue={search} placeholder="Buscar por nombre o teléfono" className="input" />
          <button className="btn-secondary">Buscar</button>
        </form>
        {clients.length === 0 ? (
          <p className="text-sm text-stone-500">No hay clientas todavía.</p>
        ) : (
          <ul className="divide-y divide-rose-50">
            {clients.map((c) => (
              <li key={c.id}>
                <Link href={`/panel/clientas/${c.id}`} className="flex items-center justify-between py-3 hover:text-rose-700">
                  <span>{c.name}</span>
                  <span className="text-sm text-stone-500">{c.loyalty_stamps} sellos · {c.phone.slice(2)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
