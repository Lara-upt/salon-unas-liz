// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactSalon } from "@/components/contact-salon";
import { Stamps } from "@/components/stamps";
import { isOwner } from "@/lib/auth";
import { loyaltyRewardAvailable } from "@/lib/rules";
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
  const mani = client.manicure_stamps ?? 0;
  const maniLeft = settings.manicureTarget - 1 - mani;

  return (
    <main className="mx-auto grid w-full max-w-sm content-start gap-4 p-5 md:max-w-3xl md:grid-cols-2">
      {nueva && (
        <p className="rounded-xl bg-tarjeta p-3 text-sm text-bosque md:col-span-2">
          ¡Listo! Esta es tu tarjeta y también te la mandamos por WhatsApp. Guarda este link o agrégalo a tu pantalla de inicio (menú del navegador → “Agregar a inicio”) para verla cuando quieras.
        </p>
      )}
      {owner && (
        <Link href={`/panel/clientas/${client.id}`} className="btn md:col-span-2">Registrar visita de {firstName}</Link>
      )}
      <section className="rounded-3xl bg-gradient-to-br from-tinta to-bosque p-6 text-arena shadow-lg ring-1 ring-beige/20 md:col-span-2">
        <h1 className="text-2xl font-semibold">Hola, {firstName} 💅</h1>
        <p className="mt-1 text-sm opacity-80">Estas son tus tarjetas de sellos.</p>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-semibold">Tarjeta de fidelidad</h2>
        <Stamps stamps={client.loyalty_stamps} target={settings.loyaltyTarget} />
        <p className="text-sm text-neutral-600">
          {loyaltyRewardAvailable(client.loyalty_stamps, settings)
            ? "🎁 ¡Tu próxima cita es gratis!"
            : `Te ${left === 1 ? "falta 1 visita" : `faltan ${left} visitas`} para tu cita gratis.`}
        </p>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-semibold">Tarjeta de manicura</h2>
        <Stamps stamps={mani} target={settings.manicureTarget} icon="✨" />
        <p className="text-sm text-neutral-600">
          {maniLeft <= 0
            ? "🎁 ¡Tu próxima manicura es gratis!"
            : `Te ${maniLeft === 1 ? "falta 1 manicura" : `faltan ${maniLeft} manicuras`} para tu manicura gratis.`}
        </p>
      </section>

      <section className="card flex flex-col items-center gap-2 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt="Tu código QR" className="w-44" />
        <p className="text-xs text-neutral-600">Muestra este código en el salón para sumar tu sello.</p>
      </section>

      <ContactSalon phone={settings.whatsappPhone} text={`¡Hola! Soy ${client.name} 💅 Quiero agendar una cita.`} label="💬 Agendar mi cita por WhatsApp" />

    </main>
  );
}
