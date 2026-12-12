import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";

export const SESSION_COOKIE = "salon_session";
const MAX_AGE_S = 60 * 60 * 24 * 30; // 30 días

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET debe tener al menos 32 caracteres.");
  return s;
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Hash de la contraseña guardada en Ajustes, o null si se usa la de Vercel. */
async function storedHash(): Promise<string | null> {
  const { data, error } = await db().from("settings").select("*").eq("id", 1).maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.admin_password_hash as string | undefined) || null;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

function verifyHash(password: string, stored: string): boolean {
  const [, salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  return safeEqual(scryptSync(password, salt, 64).toString("hex"), hash);
}

export async function checkPassword(password: string): Promise<boolean> {
  const stored = await storedHash();
  if (stored) return verifyHash(password, stored);
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  // Comparamos HMACs para que la longitud no se filtre.
  return safeEqual(sign(`pw:${password}`), sign(`pw:${expected}`));
}

/** Guarda una contraseña nueva. Cierra las sesiones abiertas en otros dispositivos. */
export async function setPassword(password: string) {
  const { error } = await db().from("settings").update({ admin_password_hash: hashPassword(password) }).eq("id", 1);
  if (error) throw new Error(error.message);
}

// La firma de la sesión incluye la contraseña vigente: al cambiarla, las sesiones viejas dejan de valer.
const sessionSig = (payload: string, stored: string | null) => sign(`${payload}|${stored ?? "env"}`);

export async function startSession() {
  const expires = Date.now() + MAX_AGE_S * 1000;
  const payload = `owner.${expires}`;
  (await cookies()).set(SESSION_COOKIE, `${payload}.${sessionSig(payload, await storedHash())}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_S,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function isOwner(): Promise<boolean> {
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!raw) return false;
  const i = raw.lastIndexOf(".");
  const payload = raw.slice(0, i);
  const sig = raw.slice(i + 1);
  const expires = Number(payload.split(".")[1]);
  if (!(Number.isFinite(expires) && expires > Date.now())) return false;
  return safeEqual(sig, sessionSig(payload, await storedHash()));
}

/** Para páginas y acciones del panel: si no hay sesión, manda a /login. */
export async function requireOwner() {
  if (!(await isOwner())) redirect("/login");
}
