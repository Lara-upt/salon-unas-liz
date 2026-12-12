import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/** IP de quien hace la petición (Vercel la pone en x-forwarded-for). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "desconocida";
}

/** ¿Ya se alcanzó el límite de eventos `kind` para `key` en la ventana? */
export async function isLimited(kind: string, key: string, limit: number, windowMin: number): Promise<boolean> {
  const since = new Date(Date.now() - windowMin * 60_000).toISOString();
  const { count, error } = await db()
    .from("rate_limits")
    .select("id", { count: "exact", head: true })
    .eq("kind", kind)
    .eq("key", key)
    .gte("created_at", since);
  if (error) {
    // Si la tabla aún no existe no bloqueamos el sistema, pero lo dejamos en el log.
    console.error("rate_limits no disponible", error.message);
    return false;
  }
  return (count ?? 0) >= limit;
}

export async function recordEvent(kind: string, key: string) {
  const { error } = await db().from("rate_limits").insert({ kind, key });
  if (error) console.error("No se pudo registrar el intento", error.message);
  // Limpieza ocasional de registros viejos.
  if (Math.random() < 0.05) {
    await db().from("rate_limits").delete().lt("created_at", new Date(Date.now() - 2 * 86_400_000).toISOString());
  }
}
