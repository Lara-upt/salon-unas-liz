import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Letras estilo grafiti (Sedgwick Ave Display y Permanent Marker, licencia OFL / Apache).
const grafiti = localFont({ src: "./fonts/SedgwickAveDisplay.woff2", variable: "--font-grafiti-src", display: "swap" });
const marker = localFont({ src: "./fonts/PermanentMarker.woff2", variable: "--font-marker-src", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  ),
  title: "Gossip with Nails",
  description: "Tarjetas de sellos y gift cards de Gossip with Nails",
};

export const viewport: Viewport = { themeColor: "#121212" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} ${grafiti.variable} ${marker.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
