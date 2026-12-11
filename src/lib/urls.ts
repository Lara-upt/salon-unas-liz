import "server-only";
import QRCode from "qrcode";

export function appUrl(path: string): string {
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${base}${path}`;
}

export const cardUrl = (token: string) => appUrl(`/tarjeta/${token}`);
export const giftUrl = (code: string) => appUrl(`/regalo/${code}`);

export function qrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, { margin: 1, width: 360, color: { dark: "#881337", light: "#ffffff" } });
}
