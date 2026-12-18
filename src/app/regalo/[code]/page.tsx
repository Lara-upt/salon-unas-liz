// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactSalon } from "@/components/contact-salon";
import { formatMoney } from "@/lib/rules";
import { findGiftCard, getSettings, listServices } from "@/lib/salon";
import { Tag, Wall } from "@/components/grafiti";

export async function generateMetadata({ params }: PageProps<"/regalo/[code]">): Promise<Metadata> {
  const { code } = await params;
  const gift = await findGiftCard(decodeURIComponent(code));
  const title = gift ? `¡${gift.recipient_name}, tienes un regalo!` : "Tienes un regalo";
  return {
    title: `${title} · Gossip with Nails`,
    description: gift ? `De parte de ${gift.buyer_name}. Ábrelo para ver tu regalo y agendar tu cita.` : undefined,
    robots: { index: false },
    openGraph: { title, siteName: "Gossip with Nails", type: "website" },
  };
}

export default async function GiftPage({ params }: PageProps<"/regalo/[code]">) {
  const { code } = await params;
  const gift = await findGiftCard(decodeURIComponent(code));
  if (!gift) notFound();
  const [settings, services] = await Promise.all([getSettings(), listServices(false)]);
  const service = services.find((s) => s.id === gift.service_id);
  const expired = new Date(gift.expires_at) <= new Date();

  const active = gift.status === "active" && !expired;
  const what = gift.description ?? (service ? service.name : formatMoney(gift.amount_cents));
  const until = new Date(gift.expires_at).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: settings.timezone });

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 p-5 md:max-w-md">
      <Wall>
        <p className="-rotate-2 font-marker text-xl text-arena">¡Tienes un regalo!</p>
        <Tag className="mt-2 -rotate-[4deg] break-words text-[58px]">{gift.recipient_name}</Tag>
        <p className="mt-4 font-marker text-[17px] text-arena/85">de parte de {gift.buyer_name} ✦</p>
      </Wall>

      <section className="card border-[3px] border-tinta px-5 py-6 text-center">
        <div className="-rotate-[1.5deg] rounded-2xl border-[3px] border-tinta bg-crema p-5 shadow-[6px_6px_0_#cbb994]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/regalo/${encodeURIComponent(gift.code)}/opengraph-image`} alt={what} className="w-full rounded-xl" width={1200} height={630} />
          <p className="mb-3 mt-3 text-sm text-neutral-600">
            {gift.amount_cents > 0 && `Valor ${formatMoney(gift.amount_cents)} · `}válida hasta el {until}
          </p>
          <p className="font-marker text-[15px] text-oro">tu código</p>
          <p className="font-mono text-xl font-semibold tracking-[0.18em]">{gift.code}</p>
        </div>

        {gift.message && <p className="mt-6 -rotate-1 font-marker text-xl">“{gift.message}”</p>}

        {active ? (
          settings.whatsappPhone && <div className="mt-5 rounded-xl border-[3px] border-tinta shadow-[4px_4px_0_#121212] [&>a]:rounded-lg">
            <ContactSalon
              phone={settings.whatsappPhone}
              text={`¡Hola! Soy ${gift.recipient_name}. Tengo una gift card (${gift.code}) y quiero agendar mi cita.`}
              label="Agendar con mi regalo"
            />
          </div>
        ) : (
          <p className="mt-5 font-marker text-lg text-neutral-700">
            {expired ? "Esta gift card ya venció." : "Esta gift card ya se usó. ¡Esperamos que la hayas disfrutado!"}
          </p>
        )}
      </section>
    </main>
  );
}
