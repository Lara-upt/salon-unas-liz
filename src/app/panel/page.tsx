// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import Link from "next/link";
import { formatBirthday } from "@/lib/rules";
import { birthdaysInMonth, getSettings, listClients, recentQrSignups } from "@/lib/salon";
import { localDateKey, zonedParts } from "@/lib/time";

export default async function ClientsPage({ searchParams }: PageProps<"/panel">) {
  const q = (await searchParams).q;
  const search = typeof q === "string" ? q : "";
  const settings = await getSettings();
  const now = new Date();
  const month = zonedParts(now, settings.timezone).month;
  const todayMd = localDateKey(now, settings.timezone).slice(5);
  const [clients, signups, birthdays] = await Promise.all([
    search ? listClients(search) : Promise.resolve([]),
    recentQrSignups(14),
    birthdaysInMonth(month),
  ]);
  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: settings.timezone });
  return (
    <>
      <section className="card">
        <h2 className="mb-3 font-semibold">🔎 Buscar clienta</h2>
        <form className="mb-4 flex gap-2">
          <input name="q" defaultValue={search} placeholder="Nombre o teléfono" className="input" autoFocus />
          <button className="btn-secondary">Buscar</button>
        </form>
        {!search ? (
          <p className="text-sm text-stone-500">Escribe el nombre o el teléfono. Las clientas se registran solas con el QR del salón.</p>
        ) : clients.length === 0 ? (
          <p className="text-sm text-stone-500">No encontré ninguna clienta con “{search}”.</p>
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
      <section className="card">
        <h2 className="mb-1 font-semibold">📲 Nuevas por QR</h2>
        <p className="mb-3 text-sm text-stone-500">Clientas que se registraron escaneando el QR del salón (últimos 14 días).</p>
        {signups.length === 0 ? (
          <p className="text-sm text-stone-500">Aún nadie se ha registrado con el QR.</p>
        ) : (
          <ul className="divide-y divide-rose-50 text-sm">
            {signups.map((c) => (
              <li key={c.id}>
                <Link href={`/panel/clientas/${c.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2 hover:text-rose-700">
                  <span className="font-medium">{c.name}</span>
                  <span className="text-stone-500">
                    {c.phone.slice(2)}
                    {c.birthday && ` · 🎂 ${formatBirthday(c.birthday)}`}
                    {` · ${fmtDate(c.created_at)}`}
                    {c.welcome_sent_at ? " · ✅ WhatsApp enviado" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {birthdays.length > 0 && (
        <section className="card">
          <h2 className="mb-3 font-semibold">🎂 Cumpleaños de este mes</h2>
          <ul className="divide-y divide-rose-50 text-sm">
            {birthdays.map((c) => (
              <li key={c.id}>
                <Link href={`/panel/clientas/${c.id}`} className="flex justify-between py-2 hover:text-rose-700">
                  <span>{c.name}{c.birthday!.slice(5) === todayMd && " · ¡hoy! 🎉"}</span>
                  <span className="text-stone-500">{formatBirthday(c.birthday!)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

    </>
  );
}
