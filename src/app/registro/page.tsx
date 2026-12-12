import type { Metadata } from "next";
import { RegistroForm } from "./registro-form";

export const metadata: Metadata = { title: "Mi tarjeta · Uñas Liz" };

// Página que abre el QR impreso del salón.
export default function RegistroPage() {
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
    </main>
  );
}
