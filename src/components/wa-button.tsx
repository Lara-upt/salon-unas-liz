import { waLink } from "@/lib/messages";

/** Botón verde que abre WhatsApp con el mensaje ya escrito. */
export function WaButton({ phone, text, children, small }: { phone: string; text: string; children: React.ReactNode; small?: boolean }) {
  return (
    <a
      href={waLink(phone, text)}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 font-medium text-white hover:bg-emerald-700 ${small ? "px-3 py-1.5 text-xs" : "px-4 py-2.5"}`}
    >
      {children}
    </a>
  );
}
