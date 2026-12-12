// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { logout } from "../login/actions";

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  await requireOwner();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col">
      <header className="print:hidden flex flex-wrap items-center gap-4 border-b border-rose-100 bg-white px-5 py-3">
        <Link href="/panel" className="text-lg font-semibold text-rose-700">Uñas Liz</Link>
        <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link href="/panel/agenda" className="hover:text-rose-700">Agenda</Link>
          <Link href="/panel" className="hover:text-rose-700">Clientas</Link>
          <Link href="/panel/gift-cards" className="hover:text-rose-700">Gift cards</Link>
          <Link href="/panel/qr" className="hover:text-rose-700">QR del salón</Link>
          <Link href="/panel/ajustes" className="hover:text-rose-700">Ajustes</Link>
        </nav>
        <form action={logout} className="ml-auto">
          <button className="text-sm text-stone-500 hover:text-rose-700">Salir</button>
        </form>
      </header>
      <main className="flex flex-col gap-5 p-5">{children}</main>
    </div>
  );
}
