// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { logout } from "../login/actions";

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  await requireOwner();
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col">
      <header className="print:hidden flex flex-wrap items-center gap-4 border-b border-beige/20 bg-tinta px-5 py-4 text-arena">
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm sm:text-base">
          <Link href="/panel/agenda" className="hover:text-beige">Agenda</Link>
          <Link href="/panel" className="hover:text-beige">Clientas</Link>
          <Link href="/panel/gift-cards" className="hover:text-beige">Gift cards</Link>
          <Link href="/panel/ajustes" className="hover:text-beige">Ajustes</Link>
          <Link href="/panel/qr" className="hover:text-beige">QR del salón</Link>
        </nav>
        <form action={logout} className="ml-auto">
          <button className="text-sm text-beige/70 hover:text-beige">Salir</button>
        </form>
      </header>
      <main className="grid items-start gap-5 p-4 sm:p-6 lg:grid-cols-2">{children}</main>
    </div>
  );
}
