import type { ReactNode } from "react";

/** Pintura escurriendo en la parte de arriba (estilo grafiti). */
export function Drip({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 380 46" preserveAspectRatio="none" aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-11 w-full ${className}`}>
      <path
        d="M0 0h380v14c-14 0-14 26-24 26s-8-22-22-22-12 18-26 18-10-14-26-14-14 30-26 30-10-30-24-30-12 12-26 12-14-12-28-12-10 24-24 24-12-24-26-24-14 10-28 10-12-18-26-18-12 26-24 26S38 14 24 14 10 30 0 30z"
        fill="#1f3a2c"
      />
    </svg>
  );
}

/** Fondo de "pared" negra con manchas verdes y doradas. */
export function Wall({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`print-color relative overflow-hidden rounded-3xl border-[3px] border-bosque bg-tinta px-6 pb-7 pt-14 text-center ${className}`}
      style={{
        backgroundImage:
          "radial-gradient(circle at 15% 20%, rgba(46,82,64,.55), transparent 40%), radial-gradient(circle at 85% 85%, rgba(156,127,79,.35), transparent 40%)",
      }}
    >
      <Drip />
      {children}
    </section>
  );
}

/** Texto grande en letra de aerosol con sombra. */
export function Tag({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`font-grafiti leading-none text-beige [text-shadow:3px_3px_0_#1f3a2c,6px_6px_0_#000] ${className}`}>{children}</div>
  );
}

/** Nombre del salón en grafiti: "Gossip with Nails" queda en dos renglones con "with" más chico. */
export function SalonName({ name, className = "" }: { name: string; className?: string }) {
  const m = name.match(/^(.+?)\s+(with|con|de|&)\s+(.+)$/i);
  return (
    <Tag className={`-rotate-[4deg] ${className}`}>
      {m ? (
        <>
          {m[1]}
          <br />
          <span className="text-[0.6em]">{m[2]}</span> {m[3]}
        </>
      ) : (
        name
      )}
    </Tag>
  );
}
