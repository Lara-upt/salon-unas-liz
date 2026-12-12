// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactSalon } from "@/components/contact-salon";
import { Stamps } from "@/components/stamps";
import { isOwner } from "@/lib/auth";
import { formatMoney, loyaltyRewardAvailable } from "@/lib/rules";
import { getClientByToken, getClientSummary } from "@/lib/salon";
import { cardUrl, qrDataUrl } from "@/lib/urls";

export const metadata: Metadata = { title: "Mi tarjeta · Uñas Liz", robots: { index: false } };

// Página pública de la clienta: se abre desde el link o el QR, sin app.
export default async function CardPage({ params, searchParams }: PageProps<"/tarjeta/[token]">) {
  const { token } = await params;
  const nueva = (await searchParams).nueva === "1";
  const client = await getClientByToken(token);
  if (!client) notFound();
  const [summary, owner, qr] = await Promise.all([
    getClientSummary(client),
    isOwner(),
    qrDataUrl(cardUrl(client.card_token)),
  ]);
  const { settings } = summary;
  const left = settings.loyaltyTarget - 1 - client.loyalty_stamps;
  const firstName = client.name.split(" ")[0];

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 p-5">
      {nueva && (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
          ¡Listo! Esta es tu tarjeta y también te la mandamos por WhatsApp. Guarda este link o agrégalo a tu pantalla de inicio (menú del navegador → “Agregar a inicio”) para verla cuando quieras.
        </p>
      )}
      {owner && (
        <Link href={`/panel/clientas/${client.id}`} className="btn">Registrar visita de {firstName}</Link>
      )}
      <section className="rounded-3xl bg-gradient-to-br from-rose-600 to-pink-500 p-6 text-white shadow-lg">
        <p className="text-sm opacity-80">{settings.salonName}</p>
        <h1 className="text-2xl font-semibold">Hola, {firstName} 💅</h1>
        <p className="mt-4 text-sm opacity-80">Tu saldo de cashback</p>
        <p className="text-4xl font-semibold">{formatMoney(summary.balanceCents)}</p>
        {summary.nextExpiry && (
          <p className="mt-1 text-xs opacity-80">
            {formatMoney(summary.nextExpiry.cents)} vencen el{" "}
            {summary.nextExpiry.at.toLocaleDateString("es-MX", { day: "numeric", month: "long", timeZone: settings.timezone })}
          </p>
        )}
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-semibold">Tarjeta de fidelidad</h2>
        <Stamps stamps={client.loyalty_stamps} target={settings.loyaltyTarget} />
        <p className="text-sm text-stone-600">
          {loyaltyRewardAvailable(client.loyalty_stamps, settings)
            ? "🎁 ¡Tu próxima cita es gratis!"
            : `Te ${left === 1 ? "falta 1 visita" : `faltan ${left} visitas`} para tu cita gratis.`}
        </p>
      </section>

      <section className="card flex flex-col items-center gap-2 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt="Tu código QR" className="w-44" />
        <p className="text-xs text-stone-500">Muestra este código en el salón para sumar tu sello.</p>
      </section>

      <ContactSalon phone={settings.whatsappPhone} text={`¡Hola! Soy ${client.name} 💅 Quiero agendar una cita.`} label="💬 Agendar mi cita por WhatsApp" />

      <p className="text-center text-xs text-stone-400">
        Ganas {settings.cashbackPercent}% de cada servicio en saldo. El saldo vence a los {settings.cashbackExpiryMonths} meses.
      </p>
    </main>
  );
}
