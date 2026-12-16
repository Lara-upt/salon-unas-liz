// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import { notFound } from "next/navigation";
import { Stamps } from "@/components/stamps";
import { formatBirthday, formatMoney, loyaltyRewardAvailable } from "@/lib/rules";
import { getClient, getClientSummary } from "@/lib/salon";
import { cardUrl, qrDataUrl } from "@/lib/urls";
import { WaButton } from "@/components/wa-button";
import { birthdayMessage, welcomeMessage } from "@/lib/messages";
import { VisitForm } from "./visit-form";
import { ActionForm } from "@/components/action-form";
import { stampManicureAction } from "../../actions";

export default async function ClientPage({ params }: PageProps<"/panel/clientas/[id]">) {
  const { id } = await params;
  const client = await getClient(id);
  if (!client) notFound();
  const summary = await getClientSummary(client);
  const { settings } = summary;
  const url = cardUrl(client.card_token);
  const qr = await qrDataUrl(url);
  const reward = loyaltyRewardAvailable(client.loyalty_stamps, settings);
  const mani = client.manicure_stamps ?? 0;
  const maniTarget = settings.manicureTarget;
  const maniFree = mani >= maniTarget - 1;

  return (
    <>
      <section className="card flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{client.name}</h1>
          <p className="text-sm text-neutral-600">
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

      <section className="card flex flex-col gap-3">
        <h2 className="font-semibold">💅 Tarjeta de manicura</h2>
        <Stamps stamps={mani} target={maniTarget} icon="✨" />
        <p className="text-sm">
          {maniFree ? "🎁 ¡Esta manicura le toca gratis!" : `Le faltan ${maniTarget - 1 - mani} manicuras para la gratis.`}
        </p>
        <ActionForm action={stampManicureAction} submit={maniFree ? "Canjear manicura gratis" : "Poner sello de manicura"}>
          <input type="hidden" name="clientId" value={client.id} />
        </ActionForm>
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Registrar visita</h2>
        <VisitForm clientId={client.id} rewardAvailable={reward} />
      </section>

      <section className="card flex flex-col items-center gap-3 text-center">
        <h2 className="font-semibold">Su tarjeta QR</h2>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt="QR de la tarjeta" className="w-48" />
        <div className="flex flex-wrap justify-center gap-2">
          <WaButton
            phone={client.phone}
            text={welcomeMessage({ name: client.name, salon: settings.salonName, cardUrl: url, loyaltyTarget: settings.loyaltyTarget, cashbackPercent: settings.cashbackPercent })}
          >
            💌 Enviarle su tarjeta
          </WaButton>
          {client.birthday && (
            <WaButton phone={client.phone} text={birthdayMessage({ name: client.name, salon: settings.salonName })}>🎂 Felicitar</WaButton>
          )}
        </div>
        <a className="text-sm text-tinta underline" href={url} target="_blank" rel="noreferrer">Ver como la clienta</a>
      </section>

      <section className="card lg:col-span-2">
        <h2 className="mb-3 font-semibold">Últimas visitas</h2>
        {summary.visits.length === 0 ? (
          <p className="text-sm text-neutral-600">Sin visitas todavía.</p>
        ) : (
          <ul className="divide-y divide-beige/40 text-sm">
            {summary.visits.map((v) => (
              <li key={v.id} className="flex justify-between py-2">
                <span>
                  {new Date(v.created_at).toLocaleDateString("es-MX", { timeZone: settings.timezone })} · {v.notes ?? v.services?.name ?? "Servicio"}
                  {v.is_free_loyalty && " 🎁"}
                </span>
                <span className="text-neutral-600">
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
