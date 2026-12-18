// Página dinámica: lee la base de datos o la sesión en cada visita.
export const instant = false;

import { PanelNav } from "@/components/panel-nav";
import { requireOwner } from "@/lib/auth";
import { notificationCount } from "@/lib/salon";
import { logout } from "../login/actions";

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  await requireOwner();
  const count = await notificationCount().catch(() => 0);
  const salir = (
    <form action={logout}>
      <button className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm text-beige/80 ring-1 ring-beige/25 hover:bg-white/5 hover:text-beige">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
        </svg>
        Salir
      </button>
    </form>
  );
  return (
    <div className="panel-bg flex w-full flex-1 flex-col">
      <PanelNav logout={salir} notifications={count} />
      <main className="mx-auto grid w-full max-w-6xl items-start gap-5 p-4 pb-28 sm:p-6 md:pb-6 lg:grid-cols-2">{children}</main>
    </div>
  );
}
