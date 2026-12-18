// Página dinámica: lee la sesión en cada visita.
export const instant = false;

import { connection } from "next/server";
import { getSettings } from "@/lib/salon";
import { appUrl, qrDataUrl } from "@/lib/urls";
import { PrintButton } from "./print-button";
import { SalonName, Wall } from "@/components/grafiti";

// Cartel con el QR del salón para imprimir y dejar a la vista.
export default async function SalonQrPage() {
  await connection();
  const settings = await getSettings();
  const qr = await qrDataUrl(appUrl("/registro"));
  return (
    <>
      <div className="flex items-center justify-between gap-4 print:hidden lg:col-span-2">
        <p className="text-sm text-arena/80">Imprime este cartel y déjalo a la vista en tu mesa. Las clientas lo escanean con la cámara del celular.</p>
        <PrintButton />
      </div>
      <div className="mx-auto w-full max-w-[380px] lg:col-span-2">
        <Wall>
          <SalonName name={settings.salonName} className="mt-2 text-[68px]" />
          <p className="mt-4 -rotate-2 font-marker text-[22px] text-arena">¡Escanea y junta sellos!</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR para registrarte" className="mx-auto mb-3 mt-5 block w-[220px] rotate-2 rounded-2xl bg-white p-2.5 shadow-[6px_6px_0_#cbb994]" />
          <p className="font-marker text-xl text-beige">{settings.manicureTarget}ª manicura o pedicura GRATIS ✦</p>
          <p className="mt-1 text-[13px] text-arena/70">Sin descargar ninguna app</p>
        </Wall>
      </div>
    </>
  );
}
