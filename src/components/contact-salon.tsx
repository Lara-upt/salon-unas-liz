import { waLink } from "@/lib/messages";

/** Botón para que la clienta escriba al salón por WhatsApp. No se muestra si no hay número configurado. */
export function ContactSalon({ phone, text, label = "💬 Escríbenos por WhatsApp" }: { phone: string | null; text: string; label?: string }) {
  if (!phone) return null;
  return (
    <a
      href={waLink(phone, text)}
      target="_blank"
      rel="noreferrer"
      className="inline-flex w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-3 font-medium text-white hover:bg-emerald-700"
    >
      {label}
    </a>
  );
}
