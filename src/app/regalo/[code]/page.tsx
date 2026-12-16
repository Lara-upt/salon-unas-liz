// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactSalon } from "@/components/contact-salon";
import { formatMoney } from "@/lib/rules";
import { findGiftCard, getSettings, listServices } from "@/lib/salon";
import { giftUrl, qrDataUrl } from "@/lib/urls";

export const metadata: Metadata = { title: "Tienes un regalo · Uñas Liz", robots: { index: false } };

export default async function GiftPage({ params }: PageProps<"/regalo/[code]">) {
  const { code } = await params;
  const gift = await findGiftCard(decodeURIComponent(code));
  if (!gift) notFound();
  const [settings, services, qr] = await Promise.all([getSettings(), listServices(false), qrDataUrl(giftUrl(gift.code))]);
  const service = services.find((s) => s.id === gift.service_id);
  const expired = new Date(gift.expires_at) <= new Date();

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 p-5 md:max-w-md">
      <section className="rounded-3xl bg-gradient-to-br from-tinta to-bosque p-6 text-center text-arena shadow-lg">
        <p className="text-5xl">🎁</p>
        <h1 className="mt-2 text-2xl font-semibold">¡{gift.recipient_name}, tienes un regalo!</h1>
        <p className="mt-1 opacity-90">De parte de {gift.buyer_name}</p>
        <p className="mt-4 text-xl font-semibold">{gift.description ?? (service ? service.name : formatMoney(gift.amount_cents))}</p>
        <p className="text-sm opacity-90">en {settings.salonName}</p>
      </section>
      {gift.message && <blockquote className="card italic text-neutral-700">“{gift.message}”</blockquote>}
      <section className="card flex flex-col items-center gap-2 text-center">
        {gift.status === "active" && !expired ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="QR del regalo" className="w-40" />
            <p className="font-mono text-lg tracking-wider">{gift.code}</p>
            <p className="text-sm text-neutral-600">
              {gift.amount_cents > 0 && `Valor ${formatMoney(gift.amount_cents)} · `}válida hasta el{" "}
              {new Date(gift.expires_at).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: settings.timezone })}
            </p>
            <p className="text-xs text-neutral-600">Agenda por WhatsApp y muestra este código en el salón.</p>
            <ContactSalon phone={settings.whatsappPhone} text={`¡Hola! Soy ${gift.recipient_name} 🎁 Tengo una gift card (${gift.code}) y quiero agendar mi cita.`} label="🎁 Agendar con mi regalo" />
          </>
        ) : (
          <p className="text-neutral-600">{expired ? "Esta gift card ya venció." : "Esta gift card ya se usó. ¡Esperamos que la hayas disfrutado!"}</p>
        )}
      </section>
    </main>
  );
}
