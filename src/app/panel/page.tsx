// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import Link from "next/link";
import { listClients } from "@/lib/salon";

export default async function ClientsPage({ searchParams }: PageProps<"/panel">) {
  const q = (await searchParams).q;
  const search = typeof q === "string" ? q : "";
  const clients = search ? await listClients(search) : [];
  return (
    <>
      <section className="card lg:col-span-2">
        <h2 className="mb-3 font-semibold">Buscar clienta</h2>
        <form className="mb-4 flex gap-2">
          <input name="q" defaultValue={search} placeholder="Nombre o teléfono" className="input" autoFocus />
          <button className="btn-secondary">Buscar</button>
        </form>
        {!search ? (
          <p className="text-sm text-neutral-600">Escribe el nombre o el teléfono. Las clientas se registran solas con el QR del salón.</p>
        ) : clients.length === 0 ? (
          <p className="text-sm text-neutral-600">No encontré ninguna clienta con “{search}”.</p>
        ) : (
          <ul className="divide-y divide-beige/40">
            {clients.map((c) => (
              <li key={c.id}>
                <Link href={`/panel/clientas/${c.id}`} className="flex items-center justify-between py-3 hover:text-bosque">
                  <span>{c.name}</span>
                  <span className="text-sm text-neutral-600">manicura {c.manicure_stamps ?? 0} · pedicura {c.pedicure_stamps ?? 0} · {c.phone.slice(2)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
