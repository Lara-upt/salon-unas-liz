"use client";

import { useTransition } from "react";
import { markNoticeAction } from "@/app/panel/actions";
import { waLink } from "@/lib/messages";

/** Botón de WhatsApp para un aviso: al usarlo, el aviso se marca como atendido y baja el contador. */
export function NoticeButton({
  kind,
  clientId,
  phone,
  text,
  children,
  small,
}: {
  kind: "welcome" | "birthday" | "maintenance";
  clientId: string;
  phone: string;
  text: string;
  children: React.ReactNode;
  small?: boolean;
}) {
  const [pending, start] = useTransition();
  return (
    <a
      href={waLink(phone, text)}
      target="_blank"
      rel="noreferrer"
      onClick={() => start(() => markNoticeAction(kind, clientId))}
      aria-busy={pending}
      className={`inline-flex items-center justify-center gap-1 rounded-xl bg-bosque font-medium text-white hover:bg-bosque-claro ${small ? "px-3 py-1.5 text-xs" : "px-4 py-2.5"} ${pending ? "opacity-60" : ""}`}
    >
      {children}
    </a>
  );
}
