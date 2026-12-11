import { NextResponse, type NextRequest } from "next/server";

// Revisión rápida: sin cookie de sesión no se entra al panel.
// La firma de la cookie se verifica en cada página y acción con requireOwner().
export function proxy(request: NextRequest) {
  if (!request.cookies.has("salon_session")) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/panel/:path*",
};
