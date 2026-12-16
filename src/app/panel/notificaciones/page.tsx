// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import Link from "next/link";
import { connection } from "next/server";
import { formatBirthday } from "@/lib/rules";
import { WaButton } from "@/components/wa-button";
import { birthdayMessage, maintenanceMessage, welcomeMessage } from "@/lib/messages";
import { birthdaysInMonth, getSettings, maintenanceDue, recentQrSignups } from "@/lib/salon";
import { cardUrl } from "@/lib/urls";
import { localDateKey, zonedParts } from "@/lib/time";

// Avisos para la manicurista: nuevas clientas por QR, cumpleaños y mantenimiento.
export default async function NotificationsPage() {
  await connection();
  const settings = await getSettings();
  const now = new Date();
  const month = zonedParts(now, settings.timezone).month;
  const todayMd = localDateKey(now, settings.timezone).slice(5);
  const [signups, birthdays, due] = await Promise.all([recentQrSignups(14), birthdaysInMonth(month), maintenanceDue(now)]);
  const salon = settings.salonName;
  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: settings.timezone });
  return (
    <>
      <section className="card">
        <h2 className="mb-1 font-semibold">📲 Nuevas por QR</h2>
        <p className="mb-3 text-sm text-neutral-600">Clientas que se registraron escaneando el QR del salón (últimos 14 días).</p>
        {signups.length === 0 ? (
          <p className="text-sm text-neutral-600">Aún nadie se ha registrado con el QR.</p>
        ) : (
          <ul className="divide-y divide-beige/40 text-sm">
            {signups.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/panel/clientas/${c.id}`} className="hover:text-bosque">
                  <span className="font-medium">{c.name}</span>
                  <span className="block text-neutral-600">
                    {c.phone.slice(2)}
                    {c.birthday && ` · 🎂 ${formatBirthday(c.birthday)}`}
                    {` · ${fmtDate(c.created_at)}`}
                  </span>
                </Link>
                <WaButton
                  small
                  phone={c.phone}
                  text={welcomeMessage({ name: c.name, salon, cardUrl: cardUrl(c.card_token), loyaltyTarget: settings.loyaltyTarget, cashbackPercent: settings.cashbackPercent })}
                >
                  💌 Enviar bienvenida
                </WaButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">🎂 Cumpleaños de este mes</h2>
        {birthdays.length === 0 ? (
          <p className="text-sm text-neutral-600">Nadie cumple años este mes.</p>
        ) : (
          <ul className="divide-y divide-beige/40 text-sm">
            {birthdays.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/panel/clientas/${c.id}`} className="hover:text-bosque">
                  {c.name}{c.birthday!.slice(5) === todayMd && " · ¡hoy! 🎉"}
                  <span className="block text-neutral-600">{formatBirthday(c.birthday!)}</span>
                </Link>
                <WaButton small phone={c.phone} text={birthdayMessage({ name: c.name, salon })}>🎂 Felicitar</WaButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-1 font-semibold">💅 Le toca mantenimiento</h2>
        <p className="mb-3 text-sm text-neutral-600">Clientas que ya cumplieron el tiempo desde su última visita y no tienen cita apartada.</p>
        {due.length === 0 ? (
          <p className="text-sm text-neutral-600">Nadie por ahora. ✨</p>
        ) : (
          <ul className="divide-y divide-beige/40 text-sm">
            {due.map((d) => (
              <li key={d.client.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/panel/clientas/${d.client.id}`} className="hover:text-bosque">
                  {d.client.name}
                  <span className="block text-neutral-600">{d.service} · hace {d.daysSince} días</span>
                </Link>
                <WaButton
                  small
                  phone={d.client.phone}
                  text={maintenanceMessage({
                    name: d.client.name,
                    salon,
                    service: d.service,
                    days: d.daysSince,
                    cardUrl: cardUrl(d.client.card_token),
                    stampsLeft: Math.max(settings.loyaltyTarget - 1 - d.client.loyalty_stamps, 0),
                  })}
                >
                  📲 Recordar
                </WaButton>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
