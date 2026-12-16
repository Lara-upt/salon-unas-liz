import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Aviso de privacidad · Uñas Liz" };

// Aviso de privacidad integral (LFPDPPP, México).
// Antes de usarlo en serio, cambia los datos marcados con [ ] por los reales del salón.
const RESPONSABLE = "[Nombre completo de la dueña del salón]";
const DOMICILIO = "[Calle, número, colonia, ciudad, estado, C.P.]";
const CONTACTO = "[Correo o WhatsApp del salón para temas de privacidad]";
const ACTUALIZADO = "12 de diciembre de 2026";

export default function PrivacidadPage() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-5 p-5 text-sm leading-relaxed text-neutral-700">
      <h1 className="text-2xl font-semibold text-tinta">Aviso de privacidad</h1>
      <p className="text-xs text-neutral-500">Última actualización: {ACTUALIZADO}</p>

      <section className="space-y-2">
        <h2 className="font-semibold text-neutral-900">¿Quién es responsable de tus datos?</h2>
        <p>
          {RESPONSABLE}, con domicilio en {DOMICILIO}, que opera el salón “Uñas Liz”, es responsable del uso y
          protección de tus datos personales.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold text-neutral-900">¿Qué datos pedimos?</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Nombre.</li>
          <li>Número de WhatsApp.</li>
          <li>Fecha de cumpleaños (día y mes).</li>
          <li>Historial de tus visitas, servicios y sellos de tu tarjeta.</li>
        </ul>
        <p>No pedimos datos sensibles ni datos bancarios.</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold text-neutral-900">¿Para qué los usamos?</h2>
        <p>Finalidades necesarias para darte el servicio:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Llevar tu tarjeta de fidelidad, sellos, cashback y tarjetas de regalo.</li>
          <li>Agendar tus citas y mandarte recordatorios por WhatsApp.</li>
        </ul>
        <p>Finalidades adicionales (puedes decir que no sin perder el servicio):</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Felicitarte en tu cumpleaños.</li>
          <li>Avisarte cuando te toque mantenimiento de uñas.</li>
        </ul>
        <p>
          Para dejar de recibir estos mensajes responde <strong>BAJA</strong> en WhatsApp o escríbenos a {CONTACTO}.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold text-neutral-900">¿Con quién se comparten?</h2>
        <p>
          No vendemos ni compartimos tus datos con otras empresas para publicidad. Se guardan en servicios que el
          salón usa para funcionar: Supabase (base de datos), Vercel (página web) y WhatsApp (mensajes). Estos
          proveedores pueden estar fuera de México y solo los usan para darnos su servicio.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold text-neutral-900">Tus derechos ARCO</h2>
        <p>
          Puedes pedir <strong>Acceso</strong> a tus datos, su <strong>Rectificación</strong> si están mal, su{" "}
          <strong>Cancelación</strong> (que los borremos) u <strong>Oponerte</strong> a su uso, y también revocar
          tu consentimiento. Envía tu solicitud a {CONTACTO} con tu nombre, tu número de WhatsApp y lo que pides.
          Te respondemos en un máximo de 20 días hábiles.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold text-neutral-900">¿Cuánto tiempo los guardamos?</h2>
        <p>
          Mientras seas clienta del salón. Si pides que los borremos, se eliminan salvo lo que la ley nos obligue a
          conservar.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold text-neutral-900">Cambios a este aviso</h2>
        <p>Cualquier cambio lo publicaremos en esta misma página.</p>
      </section>

      <p>
        <Link href="/registro" className="text-tinta underline">
          Volver al registro
        </Link>
      </p>
    </main>
  );
}
