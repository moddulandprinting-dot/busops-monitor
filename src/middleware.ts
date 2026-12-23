import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/session-constants";

/**
 * Gate ringan untuk halaman aplikasi. Validasi sesi lengkap tetap dilakukan
 * di layout server (requireUser), sehingga cookie invalid tidak menyebabkan
 * redirect loop: /dashboard -> /login, dan /login tidak dipantulkan kembali.
 */
export function middleware(request: NextRequest) {
  const hasSessionCookie = Boolean(
    request.cookies.get(SESSION_COOKIE)?.value,
  );

  if (!hasSessionCookie) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // API seed/health dan /login sengaja tidak masuk matcher agar tidak terblokir.
  matcher: [
    "/dashboard/:path*",
    "/weekly/:path*",
    "/tasks/:path*",
    "/kpi/:path*",
    "/kpi-department/:path*",
    "/announcements/:path*",
    "/profile/:path*",
  ],
};
