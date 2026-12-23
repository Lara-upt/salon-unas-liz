// Página dinámica: lee la base de datos en cada visita.
export const instant = false;

import type { Metadata } from "next";
import CardPage from "../../tarjeta/[token]/page";

export const metadata: Metadata = { title: "Mantenimiento · Gossip with Nails", robots: { index: false } };

// Mismo contenido que la tarjeta de la clienta; solo cambia la imagen de vista previa en WhatsApp.
export default async function Page(props: PageProps<"/mantenimiento/[token]">) {
  return CardPage(props as unknown as PageProps<"/tarjeta/[token]">);
}
