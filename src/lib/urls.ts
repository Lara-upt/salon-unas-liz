import "server-only";
import QRCode from "qrcode";

export function appUrl(path: string): string {
  // En Vercel, si no se configuró APP_URL, usamos el dominio de producción que Vercel nos da.
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const base = (process.env.APP_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
  return `${base}${path}`;
}

export const cardUrl = (token: string) => appUrl(`/tarjeta/${token}`);
export const giftUrl = (code: string) => appUrl(`/regalo/${code}`);

export function qrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, { margin: 1, width: 360, color: { dark: "#881337", light: "#ffffff" } });
}
