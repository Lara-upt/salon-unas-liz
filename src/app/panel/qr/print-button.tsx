"use client";

export function PrintButton() {
  return <button className="btn shrink-0" onClick={() => window.print()}>Imprimir</button>;
}
