// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { formatMoney } from "@/lib/rules";
import { findGiftCard, listGiftCards, listServices } from "@/lib/salon";
import { giftUrl } from "@/lib/urls";
import { createGiftCardAction } from "../actions";

const STATUS = { active: "Activa", redeemed: "Usada", cancelled: "Cancelada" } as const;

export default async function GiftCardsPage({ searchParams }: PageProps<"/panel/gift-cards">) {
  const nueva = (await searchParams).nueva;
  const [cards, services, created] = await Promise.all([
    listGiftCards(),
    listServices(),
    typeof nueva === "string" ? findGiftCard(nueva) : null,
  ]);

  return (
    <>
      {created && (
        <section className="card border-emerald-200 bg-emerald-50">
          <p className="font-semibold text-emerald-900">Gift card creada: <span className="font-mono">{created.code}</span></p>
          <div className="mt-3 flex flex-wrap gap-2">
            {created.recipient_phone && (
              <a
                className="btn"
                target="_blank"
                rel="noreferrer"
                href={`https://wa.me/${created.recipient_phone}?text=${encodeURIComponent(
                  `¡Hola ${created.recipient_name}! 🎁 ${created.buyer_name} te regaló una visita en Uñas Liz. Mira tu regalo aquí: ${giftUrl(created.code)}`,
                )}`}
              >
                Enviar a {created.recipient_name} por WhatsApp
              </a>
            )}
            <Link className="btn-secondary" href={`/regalo/${created.code}`} target="_blank">Ver la gift card</Link>
          </div>
        </section>
      )}

      <section className="card">
        <h2 className="mb-3 font-semibold">Vender gift card</h2>
        <ActionForm action={createGiftCardAction} submit="Crear gift card" className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="serviceId">Regalo</label>
            <select id="serviceId" name="serviceId" className="input">
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({formatMoney(s.price_cents)})</option>
              ))}
              <option value="">Monto libre</option>
            </select>
          </div>
          <div><label className="label" htmlFor="amount">Monto libre ($, solo si elegiste “Monto libre”)</label><input id="amount" name="amount" inputMode="decimal" className="input" /></div>
          <div />
          <div><label className="label" htmlFor="buyerName">Quién regala</label><input id="buyerName" name="buyerName" className="input" required /></div>
          <div><label className="label" htmlFor="buyerPhone">WhatsApp de quien regala</label><input id="buyerPhone" name="buyerPhone" inputMode="tel" className="input" /></div>
          <div><label className="label" htmlFor="recipientName">Para quién</label><input id="recipientName" name="recipientName" className="input" required /></div>
          <div><label className="label" htmlFor="recipientPhone">WhatsApp de quien recibe</label><input id="recipientPhone" name="recipientPhone" inputMode="tel" className="input" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="message">Mensaje (opcional)</label><textarea id="message" name="message" rows={2} className="input" placeholder="¡Feliz cumpleaños, hermana!" /></div>
        </ActionForm>
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Gift cards vendidas</h2>
        {cards.length === 0 ? (
          <p className="text-sm text-stone-500">Todavía no hay gift cards.</p>
        ) : (
          <ul className="divide-y divide-rose-50 text-sm">
            {cards.map((g) => (
              <li key={g.id} className="flex flex-wrap justify-between gap-2 py-2">
                <Link href={`/regalo/${g.code}`} target="_blank" className="font-mono text-rose-700">{g.code}</Link>
                <span>{g.buyer_name} → {g.recipient_name}</span>
                <span className="text-stone-500">{formatMoney(g.balance_cents)} de {formatMoney(g.amount_cents)} · {STATUS[g.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
