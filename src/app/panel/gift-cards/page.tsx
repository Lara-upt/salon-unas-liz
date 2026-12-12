// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { whatsappEnabled } from "@/lib/notify";
import { formatMoney } from "@/lib/rules";
import { findGiftCard, getSettings, listGiftCards } from "@/lib/salon";
import { localDateKey } from "@/lib/time";
import { giftUrl } from "@/lib/urls";
import { createGiftCardAction, giftCardStatusAction, resendGiftCardAction } from "../actions";

const STATUS = { active: "Activa", redeemed: "Usada", cancelled: "Cancelada" } as const;

export default async function GiftCardsPage({ searchParams }: PageProps<"/panel/gift-cards">) {
  const nueva = (await searchParams).nueva;
  const [cards, settings, created] = await Promise.all([
    listGiftCards(),
    getSettings(),
    typeof nueva === "string" ? findGiftCard(nueva) : null,
  ]);
  const tz = settings.timezone;
  const now = new Date();
  const defaultUntil = localDateKey(new Date(now.getTime() + 90 * 86_400_000), tz);
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: tz });
  const waLink = (g: NonNullable<typeof created>) =>
    `https://wa.me/${g.recipient_phone}?text=${encodeURIComponent(
      `¡Hola ${g.recipient_name}! 🎁 ${g.buyer_name} te regaló en Uñas Liz: ${g.description}. Válido hasta el ${fmtDate(g.expires_at)}. Mira tu regalo aquí: ${giftUrl(g.code)}`,
    )}`;

  return (
    <>
      {created && (
        <section className="card border-emerald-200 bg-emerald-50">
          <p className="font-semibold text-emerald-900">
            Gift card creada: <span className="font-mono">{created.code}</span>
          </p>
          <p className="mt-1 text-sm text-emerald-900">
            {created.whatsapp_sent_at
              ? `✅ Se envió por WhatsApp a ${created.recipient_name}.`
              : whatsappEnabled()
                ? "⚠️ No se pudo enviar por WhatsApp automáticamente. Envíala con el botón."
                : "WhatsApp automático aún no está conectado. Envíala con el botón (se abre tu WhatsApp con el mensaje listo)."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {!created.whatsapp_sent_at && created.recipient_phone && (
              <a className="btn" target="_blank" rel="noreferrer" href={waLink(created)}>Enviar a {created.recipient_name} por WhatsApp</a>
            )}
            <Link className="btn-secondary" href={`/regalo/${created.code}`} target="_blank">Ver la gift card</Link>
          </div>
        </section>
      )}

      <section className="card">
        <h2 className="mb-3 font-semibold">🎁 Nueva gift card</h2>
        <ActionForm action={createGiftCardAction} submit="Crear y enviar por WhatsApp" className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="description">¿Qué se regala?</label>
            <textarea id="description" name="description" rows={2} maxLength={300} className="input" placeholder="Ej. Manicura gelish + pedicura spa" required />
          </div>
          <div><label className="label" htmlFor="validUntil">Válida hasta</label><input id="validUntil" name="validUntil" type="date" defaultValue={defaultUntil} className="input" required /></div>
          <div><label className="label" htmlFor="amount">Valor en pesos (opcional)</label><input id="amount" name="amount" inputMode="decimal" className="input" placeholder="Ej. 450" /></div>
          <div><label className="label" htmlFor="buyerName">Quién regala</label><input id="buyerName" name="buyerName" className="input" required /></div>
          <div><label className="label" htmlFor="buyerPhone">WhatsApp de quien regala (opcional)</label><input id="buyerPhone" name="buyerPhone" inputMode="tel" className="input" /></div>
          <div><label className="label" htmlFor="recipientName">Para quién</label><input id="recipientName" name="recipientName" className="input" required /></div>
          <div><label className="label" htmlFor="recipientPhone">WhatsApp de quien recibe</label><input id="recipientPhone" name="recipientPhone" inputMode="tel" className="input" required /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="message">Mensaje (opcional)</label><textarea id="message" name="message" rows={2} className="input" placeholder="¡Feliz cumpleaños, hermana!" /></div>
        </ActionForm>
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Gift cards</h2>
        {cards.length === 0 ? (
          <p className="text-sm text-stone-500">Todavía no hay gift cards.</p>
        ) : (
          <ul className="divide-y divide-rose-50 text-sm">
            {cards.map((g) => {
              const expired = new Date(g.expires_at) <= now;
              return (
                <li key={g.id} className="flex flex-col gap-1 py-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <Link href={`/regalo/${g.code}`} target="_blank" className="font-mono text-rose-700">{g.code}</Link>
                    <span className="text-stone-500">
                      {expired && g.status === "active" ? "Vencida" : STATUS[g.status]} · vence {fmtDate(g.expires_at)}
                      {g.whatsapp_sent_at && " · ✅ enviada"}
                    </span>
                  </div>
                  <p>{g.buyer_name} → {g.recipient_name}: <strong>{g.description ?? formatMoney(g.amount_cents)}</strong>{g.amount_cents > 0 && g.description ? ` (${formatMoney(g.amount_cents)})` : ""}</p>
                  {g.status === "active" && !expired && (
                    <div className="flex gap-3">
                      <form action={giftCardStatusAction}>
                        <input type="hidden" name="id" value={g.id} />
                        <input type="hidden" name="status" value="redeemed" />
                        <button className="text-rose-700 underline">Marcar como usada</button>
                      </form>
                      {!g.whatsapp_sent_at && whatsappEnabled() && (
                        <form action={resendGiftCardAction}>
                          <input type="hidden" name="code" value={g.code} />
                          <button className="text-stone-600 underline">Reenviar por WhatsApp</button>
                        </form>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
