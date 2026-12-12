// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import { notFound } from "next/navigation";
import { Stamps } from "@/components/stamps";
import { formatBirthday, formatMoney, loyaltyRewardAvailable } from "@/lib/rules";
import { getClient, getClientSummary } from "@/lib/salon";
import { cardUrl, qrDataUrl } from "@/lib/urls";
import { VisitForm } from "./visit-form";

export default async function ClientPage({ params }: PageProps<"/panel/clientas/[id]">) {
  const { id } = await params;
  const client = await getClient(id);
  if (!client) notFound();
  const summary = await getClientSummary(client);
  const { settings } = summary;
  const url = cardUrl(client.card_token);
  const qr = await qrDataUrl(url);
  const reward = loyaltyRewardAvailable(client.loyalty_stamps, settings);
  const waText = encodeURIComponent(
    `Hola ${client.name} 💅 Esta es tu tarjeta de fidelidad de ${settings.salonName}. Ahí ves tus sellos y tu saldo de cashback: ${url}`,
  );

  return (
    <>
      <section className="card flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{client.name}</h1>
          <p className="text-sm text-stone-500">
            WhatsApp {client.phone.slice(2)}
            {client.birthday && ` · 🎂 ${formatBirthday(client.birthday)}`}
            {client.source === "qr" && " · se registró con el QR"}
            {client.reminders_opt_out && " · no quiere recordatorios"}
          </p>
        </div>
        <Stamps stamps={client.loyalty_stamps} target={settings.loyaltyTarget} />
        <p className="text-sm">
          {reward
            ? "🎁 ¡Esta visita le toca gratis!"
            : `Le faltan ${settings.loyaltyTarget - 1 - client.loyalty_stamps} visitas para su cita gratis.`}
        </p>
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Registrar visita</h2>
        <VisitForm clientId={client.id} rewardAvailable={reward} />
      </section>

      <section className="card flex flex-col items-center gap-3 text-center">
        <h2 className="font-semibold">Su tarjeta QR</h2>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt="QR de la tarjeta" className="w-48" />
        <a className="btn" href={`https://wa.me/${client.phone}?text=${waText}`} target="_blank" rel="noreferrer">
          Enviarle su tarjeta por WhatsApp
        </a>
        <a className="text-sm text-rose-700 underline" href={url} target="_blank" rel="noreferrer">Ver como la clienta</a>
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Últimas visitas</h2>
        {summary.visits.length === 0 ? (
          <p className="text-sm text-stone-500">Sin visitas todavía.</p>
        ) : (
          <ul className="divide-y divide-rose-50 text-sm">
            {summary.visits.map((v) => (
              <li key={v.id} className="flex justify-between py-2">
                <span>
                  {new Date(v.created_at).toLocaleDateString("es-MX", { timeZone: settings.timezone })} · {v.notes ?? v.services?.name ?? "Servicio"}
                  {v.is_free_loyalty && " 🎁"}
                </span>
                <span className="text-stone-500">
                  pagó {formatMoney(v.paid_cents)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
