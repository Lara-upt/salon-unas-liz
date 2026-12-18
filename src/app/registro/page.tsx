// Página dinámica: lee los ajustes del salón en cada visita.
export const instant = false;

import type { Metadata } from "next";
import { connection } from "next/server";
import { ContactSalon } from "@/components/contact-salon";
import { getSettings } from "@/lib/salon";
import { RegistroForm } from "./registro-form";

export const metadata: Metadata = { title: "Mi tarjeta · Gossip with Nails" };

// Página que abre el QR impreso del salón.
export default async function RegistroPage() {
  await connection();
  const settings = await getSettings();
  return (
    <main className="mx-auto flex w-full max-w-sm md:max-w-md flex-1 flex-col justify-center gap-4 p-5">
      <div className="text-center">
        <img src="/ilustraciones/manicurista.svg" alt="" className="mx-auto w-32" />
        <h1 className="mt-2 text-2xl font-semibold text-arena">Tarjeta de fidelidad</h1>
        <p className="mt-2 text-sm text-arena/80">
          Junta sellos en cada visita y en tus citas de manicura y pedicura. Al completar tu tarjeta, la siguiente es gratis.
          Sin descargar nada.
        </p>
      </div>
      <RegistroForm />
      <ContactSalon phone={settings.whatsappPhone} text="¡Hola! Quiero agendar una cita." />
    </main>
  );
}
