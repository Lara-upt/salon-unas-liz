// Página dinámica: lee la sesión en cada visita.
export const instant = false;

import { connection } from "next/server";
import { getSettings } from "@/lib/salon";
import { appUrl, qrDataUrl } from "@/lib/urls";
import { PrintButton } from "./print-button";

// Cartel con el QR del salón para imprimir y dejar a la vista.
export default async function SalonQrPage() {
  await connection();
  const settings = await getSettings();
  const qr = await qrDataUrl(appUrl("/registro"));
  return (
    <>
      <div className="flex items-center justify-between print:hidden">
        <p className="text-sm text-neutral-600">Imprime este cartel y déjalo a la vista en tu mesa. Las clientas lo escanean con la cámara del celular.</p>
        <PrintButton />
      </div>
      <section className="card mx-auto flex w-full max-w-md flex-col items-center gap-4 p-10 text-center print:border-0 print:shadow-none">
        <p className="text-5xl">💅</p>
        <h1 className="text-3xl font-semibold text-tinta">{settings.salonName}</h1>
        <p className="text-lg">Escanea y obtén tu tarjeta de fidelidad</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt="QR del salón" className="w-72" />
        <p className="text-neutral-600">
          Tu {settings.loyaltyTarget}ª cita es <strong>gratis</strong> · {settings.cashbackPercent}% de cashback en cada visita
        </p>
        <p className="text-xs text-neutral-400">Sin descargar ninguna app</p>
      </section>
    </>
  );
}
