import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Archivos que la imagen del regalo lee del disco.
  outputFileTracingIncludes: {
    "/regalo/[code]/opengraph-image": ["./src/app/fonts/*.ttf", "./public/ilustraciones/regalo.svg"],
    "/cumple/[token]/opengraph-image": ["./src/app/fonts/*.ttf"],
    "/mantenimiento/[token]/opengraph-image": ["./src/app/fonts/*.ttf"],
    "/tarjeta/[token]/opengraph-image": ["./src/app/fonts/*.ttf", "./public/ilustraciones/esmalte.svg"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      {
        source: "/(panel|tarjeta|regalo)/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
