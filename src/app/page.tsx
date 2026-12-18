import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
      <img src="/ilustraciones/manicurista.svg" alt="" className="w-40" />
      <p className="text-arena/80">
        Agenda tu cita por WhatsApp. Tu tarjeta de fidelidad y tu saldo de cashback llegan a tu
        celular con un link, sin instalar nada.
      </p>
      <Link href="/login" className="text-sm text-beige underline">
        Acceso para el salón
      </Link>
    </main>
  );
}
