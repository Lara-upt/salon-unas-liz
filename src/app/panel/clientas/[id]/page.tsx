// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import { notFound } from "next/navigation";
import { Stamps } from "@/components/stamps";
import { formatBirthday, formatMoney } from "@/lib/rules";
import { getClient, getClientSummary, stampHistory } from "@/lib/salon";
import { birthdayUrl, cardUrl } from "@/lib/urls";
import { NoticeButton } from "@/components/notice-button";
import { birthdayMessage, welcomeMessage } from "@/lib/messages";
import { VisitForm } from "./visit-form";
import { ActionForm } from "@/components/action-form";
import { stampCardAction } from "../../actions";

export default async function ClientPage({ params }: PageProps<"/panel/clientas/[id]">) {
  const { id } = await params;
  const client = await getClient(id);
  if (!client) notFound();
  const [summary, history] = await Promise.all([getClientSummary(client), stampHistory(client.id)]);
  const { settings } = summary;
  const url = cardUrl(client.card_token);
  const cards = [
    { kind: "manicure", title: "Tarjeta de fidelidad en manicura", name: "manicura", icon: "manicura" as const, stamps: client.manicure_stamps ?? 0, target: settings.manicureTarget },
    { kind: "pedicure", title: "Tarjeta de fidelidad en pedicura", name: "pedicura", icon: "pedicura" as const, stamps: client.pedicure_stamps ?? 0, target: settings.pedicureTarget },
  ].map((c) => ({ ...c, free: c.stamps >= c.target - 1 }));

  return (
    <>
      <section className="card flex flex-col gap-4 lg:col-span-2">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-beige pb-4">
          <div>
            <h1 className="text-2xl font-semibold">{client.name}</h1>
            {(client.source === "qr" || client.reminders_opt_out) && (
              <p className="text-xs text-neutral-600">
                {client.source === "qr" && "Se registró con el QR"}
                {client.source === "qr" && client.reminders_opt_out && " · "}
                {client.reminders_opt_out && "No quiere recordatorios"}
              </p>
            )}
          </div>
          <dl className="flex flex-wrap gap-2 text-sm">
            <div className="rounded-xl bg-crema px-3 py-1.5">
              <dt className="text-[11px] uppercase tracking-wide text-neutral-600">Teléfono</dt>
              <dd className="font-medium">{client.phone.slice(2)}</dd>
            </div>
            <div className="rounded-xl bg-crema px-3 py-1.5">
              <dt className="text-[11px] uppercase tracking-wide text-neutral-600">Cumpleaños</dt>
              <dd className="font-medium">{client.birthday ? formatBirthday(client.birthday) : "Sin registrar"}</dd>
            </div>
          </dl>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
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
        </div>
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Registrar visita</h2>
        <VisitForm clientId={client.id} />
      </section>

      <section className="card flex flex-col items-center gap-3 text-center">
        <h2 className="font-semibold">Su tarjeta</h2>
        <p className="text-sm text-neutral-600">Mándale el link para que vea sus sellos desde su celular.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <NoticeButton
            kind="welcome"
            clientId={client.id}
            phone={client.phone}
            text={welcomeMessage({ name: client.name, salon: settings.salonName, cardUrl: url, loyaltyTarget: settings.manicureTarget, cashbackPercent: settings.cashbackPercent })}
          >
            Enviarle su tarjeta
          </NoticeButton>
          {client.birthday && (
            <NoticeButton kind="birthday" clientId={client.id} phone={client.phone} text={birthdayMessage({ name: client.name, salon: settings.salonName, url: birthdayUrl(client.card_token) })}>Felicitar</NoticeButton>
          )}
        </div>
        <a className="text-sm text-tinta underline" href={url} target="_blank" rel="noreferrer">Ver como la clienta</a>
      </section>

      <section className="card lg:col-span-2">
        <h2 className="mb-3 font-semibold">Historial de sellos y canjes</h2>
        {history.length === 0 ? (
          <p className="text-sm text-neutral-600">Todavía no hay sellos anotados.</p>
        ) : (
          <ul className="divide-y divide-beige/40 text-sm">
            {history.map((e) => {
              const card = e.kind === "manicure" ? "manicura" : "pedicura";
              const target = e.kind === "manicure" ? settings.manicureTarget : settings.pedicureTarget;
              return (
                <li key={e.id} className="flex flex-wrap justify-between gap-2 py-2">
                  <span>
                    {new Date(e.created_at).toLocaleString("es-MX", { timeZone: settings.timezone, dateStyle: "medium", timeStyle: "short" })}
                    {" · "}
                    {e.action === "redeem" ? <strong>Canjeó {card} gratis</strong> : <>Sello de {card}</>}
                  </span>
                  <span className="text-neutral-600">
                    {e.action === "redeem" ? "La tarjeta empezó de nuevo" : `Quedó en ${e.stamps_after} de ${target - 1}`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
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
