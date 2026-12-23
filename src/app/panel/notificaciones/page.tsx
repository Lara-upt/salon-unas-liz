// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import Link from "next/link";
import { connection } from "next/server";
import { formatBirthday } from "@/lib/rules";
import { NoticeButton } from "@/components/notice-button";
import { birthdayMessage, maintenanceMessage, welcomeMessage } from "@/lib/messages";
import { birthdaysInMonth, getSettings, maintenanceDue, recentQrSignups } from "@/lib/salon";
import { birthdayUrl, cardUrl, maintenanceUrl } from "@/lib/urls";
import { localDateKey, zonedParts } from "@/lib/time";

function Count({ n }: { n: number }) {
  return <span className="ml-2 rounded-full bg-tinta px-2 py-0.5 align-middle text-xs font-semibold text-arena">{n}</span>;
}

// Avisos pendientes para la manicurista. Al mandar el WhatsApp de un aviso, desaparece y baja el contador.
export default async function NotificationsPage() {
  await connection();
  const settings = await getSettings();
  const now = new Date();
  const { month, year } = zonedParts(now, settings.timezone);
  const todayMd = localDateKey(now, settings.timezone).slice(5);
  const [signups, birthdays, due] = await Promise.all([recentQrSignups(14), birthdaysInMonth(month, year), maintenanceDue(now)]);
  const salon = settings.salonName;
  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: settings.timezone });

  return (
    <>
      <section className="card">
        <h2 className="mb-1 font-semibold">Nuevas por QR<Count n={signups.length} /></h2>
        <p className="mb-3 text-sm text-neutral-600">Se registraron con el QR del salón y aún no les mandas la bienvenida.</p>
        {signups.length === 0 ? (
          <p className="text-sm text-neutral-600">Todo al día.</p>
        ) : (
          <ul className="divide-y divide-beige/40 text-sm">
            {signups.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/panel/clientas/${c.id}`} className="hover:text-bosque">
                  <span className="font-medium">{c.name}</span>
                  <span className="block text-neutral-600">
                    {c.phone.slice(2)}
                    {c.birthday && ` · cumpleaños ${formatBirthday(c.birthday)}`}
                    {` · ${fmtDate(c.created_at)}`}
                  </span>
                </Link>
                <NoticeButton
                  small
                  kind="welcome"
                  clientId={c.id}
                  phone={c.phone}
                  text={welcomeMessage({ name: c.name, salon, cardUrl: cardUrl(c.card_token), loyaltyTarget: settings.manicureTarget, cashbackPercent: settings.cashbackPercent })}
                >
                  Enviar bienvenida
                </NoticeButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-1 font-semibold">Cumpleaños de este mes<Count n={birthdays.length} /></h2>
        <p className="mb-3 text-sm text-neutral-600">Clientas que todavía no felicitas este año.</p>
        {birthdays.length === 0 ? (
          <p className="text-sm text-neutral-600">Todo al día.</p>
        ) : (
          <ul className="divide-y divide-beige/40 text-sm">
            {birthdays.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/panel/clientas/${c.id}`} className="hover:text-bosque">
                  {c.name}
                  {c.birthday!.slice(5) === todayMd && <span className="ml-1 font-semibold text-bosque">· ¡hoy!</span>}
                  <span className="block text-neutral-600">{formatBirthday(c.birthday!)}</span>
                </Link>
                <NoticeButton small kind="birthday" clientId={c.id} phone={c.phone} text={birthdayMessage({ name: c.name, salon, url: birthdayUrl(c.card_token) })}>
                  Felicitar
                </NoticeButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-1 font-semibold">Le toca mantenimiento<Count n={due.length} /></h2>
        <p className="mb-3 text-sm text-neutral-600">Ya cumplieron el tiempo desde su última visita y no tienen cita apartada.</p>
        {due.length === 0 ? (
          <p className="text-sm text-neutral-600">Todo al día.</p>
        ) : (
          <ul className="divide-y divide-beige/40 text-sm">
            {due.map((d) => (
              <li key={d.client.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/panel/clientas/${d.client.id}`} className="hover:text-bosque">
                  {d.client.name}
                  <span className="block text-neutral-600">{d.service} · hace {d.daysSince} días</span>
                </Link>
                <NoticeButton
                  small
                  kind="maintenance"
                  clientId={d.client.id}
                  phone={d.client.phone}
                  text={maintenanceMessage({
                    name: d.client.name,
                    salon,
                    service: d.service,
                    days: d.daysSince,
                    cardUrl: maintenanceUrl(d.client.card_token),
                    stampsLeft: Math.max(settings.manicureTarget - 1 - (d.client.manicure_stamps ?? 0), 0),
                  })}
                >
                  Recordar
                </NoticeButton>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
