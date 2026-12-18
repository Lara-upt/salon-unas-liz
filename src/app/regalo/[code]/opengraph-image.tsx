import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { formatMoney } from "@/lib/rules";
import { findGiftCard, getSettings, listServices } from "@/lib/salon";

// Imagen del regalo: se ve en la página y como vista previa al mandar el link por WhatsApp.
export const alt = "Tarjeta de regalo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GRAFITI = join(process.cwd(), "src/app/fonts/SedgwickAveDisplay.ttf");
const MARKER = join(process.cwd(), "src/app/fonts/PermanentMarker.ttf");
const REGALO = join(process.cwd(), "public/ilustraciones/regalo.svg");

const DRIP =
  "data:image/svg+xml;base64," +
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 46" preserveAspectRatio="none"><path d="M0 0h380v14c-14 0-14 26-24 26s-8-22-22-22-12 18-26 18-10-14-26-14-14 30-26 30-10-30-24-30-12 12-26 12-14-12-28-12-10 24-24 24-12-24-26-24-14 10-28 10-12-18-26-18-12 26-24 26S38 14 24 14 10 30 0 30z" fill="#1f3a2c"/></svg>',
  ).toString("base64");

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [gift, settings, grafiti, marker, regalo] = await Promise.all([
    findGiftCard(decodeURIComponent(code)),
    getSettings(),
    readFile(GRAFITI),
    readFile(MARKER),
    readFile(REGALO).then((b) => `data:image/svg+xml;base64,${b.toString("base64")}`),
  ]);
  const services = gift?.service_id ? await listServices(false) : [];
  const service = services.find((s) => s.id === gift?.service_id);
  const what = gift ? (gift.description ?? (service ? service.name : formatMoney(gift.amount_cents))) : "Tarjeta de regalo";
  const long = what.length > 22;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: "#121212",
          backgroundImage:
            "radial-gradient(circle at 12% 25%, rgba(46,82,64,0.75), transparent 45%), radial-gradient(circle at 90% 90%, rgba(156,127,79,0.45), transparent 45%)",
          border: "10px solid #1f3a2c",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={DRIP} width={1180} height={110} style={{ position: "absolute", top: 0, left: 0 }} alt="" />
        <div style={{ display: "flex", alignItems: "center", gap: 56, padding: "120px 70px 60px", width: "100%" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 330,
              height: 330,
              borderRadius: 40,
              background: "#faf6ee",
              border: "6px solid #121212",
              boxShadow: "14px 14px 0 #cbb994",
              transform: "rotate(-4deg)",
              flexShrink: 0,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={regalo} width={230} height={230} alt="" />
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ fontFamily: "Marker", fontSize: 44, color: "#ece4d4", transform: "rotate(-2deg)" }}>¡Tienes un regalo!</div>
            <div
              style={{
                fontFamily: "Grafiti",
                fontSize: long ? 78 : 104,
                lineHeight: 1,
                color: "#cbb994",
                marginTop: 18,
                textShadow: "5px 5px 0 #1f3a2c, 10px 10px 0 #000",
                transform: "rotate(-3deg)",
              }}
            >
              {what}
            </div>
            <div style={{ fontFamily: "Marker", fontSize: 36, color: "#ece4d4", opacity: 0.85, marginTop: 30 }}>
              {`en ${settings.salonName}`}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Grafiti", data: grafiti, style: "normal", weight: 400 },
        { name: "Marker", data: marker, style: "normal", weight: 400 },
      ],
    },
  );
}
