import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getClientByToken, getSettings } from "@/lib/salon";

// Vista previa del mensaje de cumpleaños en WhatsApp. El link abre la tarjeta de la clienta.
export const alt = "Feliz cumpleaños";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GRAFITI = join(process.cwd(), "src/app/fonts/SedgwickAveDisplay.ttf");
const MARKER = join(process.cwd(), "src/app/fonts/PermanentMarker.ttf");

const DRIP =
  "data:image/svg+xml;base64," +
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 46" preserveAspectRatio="none"><path d="M0 0h380v14c-14 0-14 26-24 26s-8-22-22-22-12 18-26 18-10-14-26-14-14 30-26 30-10-30-24-30-12 12-26 12-14-12-28-12-10 24-24 24-12-24-26-24-14 10-28 10-12-18-26-18-12 26-24 26S38 14 24 14 10 30 0 30z" fill="#1f3a2c"/></svg>',
  ).toString("base64");

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [client, settings, grafiti, marker] = await Promise.all([
    getClientByToken(token),
    getSettings(),
    readFile(GRAFITI),
    readFile(MARKER),
  ]);
  const name = client ? client.name.split(" ")[0] : "";
  const hello = name ? `¡Hoy es tu día, ${name}!` : "¡Hoy es tu día!";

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
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ display: "flex", gap: 26, marginBottom: 4 }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <div style={{ width: 16, height: 24, borderRadius: 999, background: "#9c7f4f" }} />
                    <div style={{ width: 12, height: 44, background: i === 1 ? "#1f3a2c" : "#cbb994", border: "3px solid #121212" }} />
                  </div>
                ))}
              </div>
              <div style={{ width: 190, height: 64, background: "#1f3a2c", border: "5px solid #121212", borderRadius: "16px 16px 0 0", display: "flex", alignItems: "flex-end", justifyContent: "space-around" }}>
                {[0, 1, 2, 3, 4].map((i) => <div key={i} style={{ width: 22, height: 26, background: "#ece4d4", borderRadius: "0 0 999px 999px", marginBottom: 34 }} />)}
              </div>
              <div style={{ width: 240, height: 76, background: "#cbb994", border: "5px solid #121212", borderTop: "none", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Marker", fontSize: 26, color: "#121212" }}>
                Gossip
              </div>
              <div style={{ width: 280, height: 14, background: "#121212", borderRadius: 999 }} />
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ fontFamily: "Marker", fontSize: 44, color: "#ece4d4", transform: "rotate(-2deg)" }}>{hello}</div>
            <div
              style={{
                fontFamily: "Grafiti",
                fontSize: 110,
                lineHeight: 1,
                color: "#cbb994",
                marginTop: 18,
                textShadow: "5px 5px 0 #1f3a2c, 10px 10px 0 #000",
                transform: "rotate(-3deg)",
              }}
            >
              Feliz cumple
            </div>
            <div style={{ fontFamily: "Marker", fontSize: 30, color: "#ece4d4", opacity: 0.85, marginTop: 30 }}>
              {`Con cariño, ${settings.salonName}`}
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
