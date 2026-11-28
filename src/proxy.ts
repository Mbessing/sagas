import { NextResponse, type NextRequest } from "next/server";
import { currencyForCountry, GEO_COOKIE } from "@/lib/currency";

/**
 * Picks the visitor's currency from their country (Vercel's geo header) and
 * stores it in a cookie the browser can read. A currency the visitor picks
 * by hand (saved in localStorage) still wins.
 */
export function proxy(request: NextRequest) {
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
  matcher: ["/((?!api|_next/static|_next/image|images|favicon.ico).*)"],
};
