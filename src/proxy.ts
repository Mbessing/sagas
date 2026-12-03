import { NextResponse, type NextRequest } from "next/server";
import { currencyForCountry, GEO_COOKIE } from "@/lib/currency";

/**
 * The manual builder (/manual and /api/manual) is the unpublished product, so it sits behind a password.
 * Set MANUAL_PASSWORD in Vercel (any user name works in the browser prompt). Without it the builder
 * is open only on your own computer and on read-only preview deployments; it is hidden (404) on the
 * live site and on any deployment that can save (MANUAL_GITHUB_TOKEN set), so saving always needs the password.
 */
function guardManual(request: NextRequest): NextResponse | null {
  const password = process.env.MANUAL_PASSWORD;
  if (!password) {
    if (process.env.VERCEL_ENV === "production" || process.env.MANUAL_GITHUB_TOKEN) return new NextResponse("Not found", { status: 404 });
    return null;
  }
  const header = request.headers.get("authorization") ?? "";
  const [scheme, encoded] = header.split(" ");
  if (scheme === "Basic" && encoded) {
    const decoded = atob(encoded);
    const given = decoded.slice(decoded.indexOf(":") + 1);
    if (given === password) return null;
  }
  return new NextResponse("Password needed for the Sagas manual builder.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Sagas manual builder", charset="UTF-8"' },
  });
}

/**
 * Picks the visitor's currency from their country (Vercel's geo header) and
 * stores it in a cookie the browser can read. A currency the visitor picks
 * by hand (saved in localStorage) still wins.
 */
export function proxy(request: NextRequest) {
  const p = request.nextUrl.pathname;
  if (p === "/manual" || p.startsWith("/manual/") || p.startsWith("/api/manual")) {
    return guardManual(request) ?? NextResponse.next();
  }
  const response = NextResponse.next();
  const country = request.headers.get("x-vercel-ip-country");
  if (country) {
    const currency = currencyForCountry(country);
    if (request.cookies.get(GEO_COOKIE)?.value !== currency) {
      response.cookies.set(GEO_COOKIE, currency, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
    }
  }
  return response;
}

export const config = {
  // /manual-assets holds only the manual's fonts, stylesheet and layout engine (no content), so it stays public.
  matcher: ["/api/manual/:path*", "/api/manual-themes", "/((?!api|_next/static|_next/image|images|manual-assets|favicon.ico).*)"],
};
