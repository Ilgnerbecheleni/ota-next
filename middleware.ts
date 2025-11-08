import { NextResponse } from "next/server";

export const config = {
  matcher: [
    "/api/:path*",   // proteger APIs
    // você pode liberar /api/ota/check e /api/ota/file se quiser sem token
  ],
};

export function middleware(req: Request) {
  const url = new URL(req.url);
  // deixe check/file sem token (dispositivos podem não setar header facilmente)
  if (url.pathname.startsWith("/api/ota/check") || url.pathname.startsWith("/api/ota/file")) {
    return NextResponse.next();
  }

  const secret = process.env.OTA_SECRET;
  const token = req.headers.get("x-ota-token") || url.searchParams.get("token");
  if (!secret || token !== secret) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  return NextResponse.next();
}
