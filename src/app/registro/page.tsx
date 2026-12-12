// Página dinámica: lee los ajustes del salón en cada visita.
export const instant = false;

import type { Metadata } from "next";
import { connection } from "next/server";
import { ContactSalon } from "@/components/contact-salon";
import { getSettings } from "@/lib/salon";
import { RegistroForm } from "./registro-form";

export const metadata: Metadata = { title: "Mi tarjeta · Uñas Liz" };

// Página que abre el QR impreso del salón.
export default async function RegistroPage() {
  await connection();
  const settings = await getSettings();
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 p-5">
      <div className="text-center">
        <p className="text-5xl">💅</p>
        <h1 className="mt-2 text-2xl font-semibold text-rose-700">Tarjeta de fidelidad Uñas Liz</h1>
        <p className="mt-2 text-sm text-stone-600">
          Junta sellos en cada visita y tu 6ª cita es gratis. Además ganas cashback para tus próximas visitas.
          Sin descargar nada.
        </p>
      </div>
      <RegistroForm />
      <ContactSalon phone={settings.whatsappPhone} text="¡Hola! 💅 Quiero agendar una cita." />
    </main>
  );
}
