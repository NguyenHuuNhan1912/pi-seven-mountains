import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { isMountain } from "@/data/mountains";

/** Vietnamese is the default. A saved choice wins; the browser language is not guessed. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const [, locale, section, slug] = pathname.split("/");
  if (isLocale(locale)) {
    // An unknown mountain is decided here, before streaming starts, so that it is a real 404.
    if (section !== "mountains" || isMountain(slug ?? "")) return;
    const missing = request.nextUrl.clone();
    missing.pathname = `/${locale}/not-found`;
    return NextResponse.rewrite(missing);
  }

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const url = request.nextUrl.clone();
  url.pathname = `/${isLocale(saved) ? saved : defaultLocale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
