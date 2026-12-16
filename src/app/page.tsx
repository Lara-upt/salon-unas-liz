import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl font-semibold text-tinta">Uñas Liz 💅</h1>
      <p className="text-neutral-600">
        Agenda tu cita por WhatsApp. Tu tarjeta de fidelidad y tu saldo de cashback llegan a tu
        celular con un link, sin instalar nada.
      </p>
      <Link href="/login" className="text-sm text-neutral-400 underline">
        Acceso para el salón
      </Link>
    </main>
  );
}
