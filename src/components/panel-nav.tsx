"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

const ITEMS = [
  { href: "/panel/agenda", label: "Agenda", icon: icon(<><rect x="3" y="4.5" width="18" height="16" rx="2.5" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /></>) },
  { href: "/panel", label: "Clientas", icon: icon(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" /><path d="M16 4.8a3.3 3.3 0 0 1 0 6.4M18 14.8c1.8.7 3 2.5 3.5 5.2" /></>) },
  { href: "/panel/gift-cards", label: "Gift cards", short: "Regalos", icon: icon(<><rect x="3" y="8" width="18" height="13" rx="2" /><path d="M3 12h18M12 8v13" /><path d="M12 8C10.5 4 6.5 4 7 6.5S12 8 12 8zM12 8c1.5-4 5.5-4 5-1.5S12 8 12 8z" /></>) },
  { href: "/panel/ajustes", label: "Ajustes", icon: icon(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>) },
  { href: "/panel/qr", label: "QR del salón", short: "QR", icon: icon(<><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4" /></>) },
  { href: "/panel/notificaciones", label: "Notificaciones", short: "Avisos", icon: icon(<><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" /></>) },
];

/** Menú del panel: barra de pestañas arriba en computadora/tablet y abajo en celular. */
export function PanelNav({ logout, notifications = 0 }: { logout: ReactNode; notifications?: number }) {
  const badge = (href: string, small = false) =>
    href === "/panel/notificaciones" && notifications > 0 ? (
      <span
        aria-label={`${notifications} notificaciones`}
        className={`flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 font-semibold leading-5 text-white ${small ? "absolute -right-1 -top-1 text-[10px]" : "text-xs"}`}
      >
        {notifications > 99 ? "99+" : notifications}
      </span>
    ) : null;
  const path = usePathname();
  const router = useRouter();
  // Revisa cada minuto si llegaron avisos nuevos (solo con la pestaña a la vista).
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 60_000);
    const onFocus = () => router.refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [router]);
  const active = (href: string) => (href === "/panel" ? path === "/panel" || path.startsWith("/panel/clientas") : path.startsWith(href));

  return (
    <>
      {/* Computadora y tablet */}
      <header className="sticky top-0 z-20 hidden border-b border-beige/15 bg-tinta/95 backdrop-blur print:hidden md:block">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-3">
          <nav className="flex flex-1 gap-1 rounded-2xl bg-white/5 p-1 ring-1 ring-beige/15">
            {ITEMS.map((it) => (
              <Link
                key={it.href}
                href={it.href}
                aria-current={active(it.href) ? "page" : undefined}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active(it.href) ? "bg-tarjeta text-tinta shadow-sm" : "text-arena/75 hover:bg-white/5 hover:text-arena"
                }`}
              >
                {it.icon}
                <span className="lg:hidden">{it.short ?? it.label}</span>
                <span className="hidden lg:inline">{it.label}</span>
                {badge(it.href)}
              </Link>
            ))}
          </nav>
          {logout}
        </div>
      </header>

      {/* Celular: barra arriba solo con Salir, menú abajo */}
      <header className="flex items-center justify-between border-b border-beige/15 px-4 py-2 print:hidden md:hidden">
        <span className="text-lg font-semibold text-beige">{ITEMS.find((it) => active(it.href))?.label ?? "Panel"}</span>
        {logout}
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t border-beige/15 bg-tinta/95 pb-[env(safe-area-inset-bottom)] backdrop-blur print:hidden md:hidden">
        {ITEMS.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active(it.href) ? "page" : undefined}
            className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${active(it.href) ? "text-beige" : "text-arena/60"}`}
          >
            <span className={`relative rounded-full px-3 py-1 ${active(it.href) ? "bg-tarjeta text-tinta" : ""}`}>
              {it.icon}
              {badge(it.href, true)}
            </span>
            {it.short ?? it.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
