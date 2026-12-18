// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import { notFound } from "next/navigation";
import { Stamps } from "@/components/stamps";
import { formatBirthday, formatMoney, loyaltyRewardAvailable } from "@/lib/rules";
import { getClient, getClientSummary } from "@/lib/salon";
import { cardUrl } from "@/lib/urls";
import { NoticeButton } from "@/components/notice-button";
import { birthdayMessage, welcomeMessage } from "@/lib/messages";
import { VisitForm } from "./visit-form";
import { ActionForm } from "@/components/action-form";
import { stampCardAction } from "../../actions";

export default async function ClientPage({ params }: PageProps<"/panel/clientas/[id]">) {
  const { id } = await params;
  const client = await getClient(id);
  if (!client) notFound();
  const summary = await getClientSummary(client);
  const { settings } = summary;
  const url = cardUrl(client.card_token);
  const reward = loyaltyRewardAvailable(client.loyalty_stamps, settings);
  const cards = [
    { kind: "manicure", title: "Tarjeta de manicura", name: "manicura", icon: "manicura" as const, stamps: client.manicure_stamps ?? 0, target: settings.manicureTarget },
    { kind: "pedicure", title: "Tarjeta de pedicura", name: "pedicura", icon: "pedicura" as const, stamps: client.pedicure_stamps ?? 0, target: settings.pedicureTarget },
  ].map((c) => ({ ...c, free: c.stamps >= c.target - 1 }));

  return (
    <>
      <section className="card flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{client.name}</h1>
          <p className="text-sm text-neutral-600">
            WhatsApp {client.phone.slice(2)}
            {client.birthday && ` · cumpleaños ${formatBirthday(client.birthday)}`}
            {client.source === "qr" && " · se registró con el QR"}
            {client.reminders_opt_out && " · no quiere recordatorios"}
          </p>
        </div>
        <Stamps stamps={client.loyalty_stamps} target={settings.loyaltyTarget} />
        <p className="text-sm">
          {reward
            ? "¡Esta visita le toca gratis!"
            : `Le faltan ${settings.loyaltyTarget - 1 - client.loyalty_stamps} visitas para su cita gratis.`}
        </p>
      </section>

      <section className="card flex flex-col gap-4">
        <h2 className="font-semibold">Sellar tarjetas</h2>
        {cards.map((c) => (
          <div key={c.kind} className="flex flex-col gap-2 rounded-xl border border-beige bg-crema p-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">{c.title}</h3>
              <span className="text-xs text-neutral-600">{c.free ? "Le toca gratis" : `${c.stamps} de ${c.target - 1}`}</span>
            </div>
            <Stamps stamps={c.stamps} target={c.target} icon={c.icon} />
            <ActionForm action={stampCardAction} submit={c.free ? `Canjear ${c.name} gratis` : `Sellar ${c.name}`}>
              <input type="hidden" name="clientId" value={client.id} />
              <input type="hidden" name="kind" value={c.kind} />
            </ActionForm>
          </div>
        ))}
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Registrar visita</h2>
        <VisitForm clientId={client.id} rewardAvailable={reward} />
      </section>

      <section className="card flex flex-col items-center gap-3 text-center">
        <h2 className="font-semibold">Su tarjeta</h2>
        <p className="text-sm text-neutral-600">Mándale el link para que vea sus sellos desde su celular.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <NoticeButton
            kind="welcome"
            clientId={client.id}
            phone={client.phone}
            text={welcomeMessage({ name: client.name, salon: settings.salonName, cardUrl: url, loyaltyTarget: settings.loyaltyTarget, cashbackPercent: settings.cashbackPercent })}
          >
            Enviarle su tarjeta
          </NoticeButton>
          {client.birthday && (
            <NoticeButton kind="birthday" clientId={client.id} phone={client.phone} text={birthdayMessage({ name: client.name, salon: settings.salonName })}>Felicitar</NoticeButton>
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
                  {v.is_free_loyalty && " · gratis"}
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
