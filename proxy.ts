import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { defaultLocale, isLocale, locales, type Locale } from "@/lib/i18n/config";

// Pick the best language from the browser's Accept-Language header.
function detectLocale(request: NextRequest): Locale {
  const header = request.headers.get("accept-language") ?? "";
  const preferred = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.slice(0, 2).toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);

  for (const { lang } of preferred) {
    if (isLocale(lang)) return lang;
  }
  return defaultLocale;
}

// Backoffice: refresh the Supabase session, and send anyone signed out to the login page.
// (The admin list itself is checked in the panel layout and in every server action.)
async function guardAdmin(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const onLogin = pathname === "/admin/login";

  let response = NextResponse.next({ request });
  let signedIn = false;

  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
        },
      },
    });
    const { data } = await supabase.auth.getUser();
    signedIn = !!data.user;
  }

  const redirectTo = (path: string, query = "") => {
    const to = request.nextUrl.clone();
    to.pathname = path;
    to.search = query;
    const res = NextResponse.redirect(to);
    // keep any refreshed session cookies
    for (const c of response.cookies.getAll()) res.cookies.set(c);
    return res;
  };

  if (!signedIn && !onLogin) {
    return redirectTo("/admin/login", pathname === "/admin" ? "" : `?next=${encodeURIComponent(pathname + search)}`);
  }
  if (signedIn && onLogin) return redirectTo("/admin");

  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

// Any site URL without a language prefix (e.g. "/") is redirected to /en, /fr or /ar.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return guardAdmin(request);

  const hasLocale = locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return;

  const url = request.nextUrl.clone();
  url.pathname = `/${detectLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals, static files (anything with a dot) and metadata routes.
  matcher: ["/((?!_next|api|images|.*\\..*).*)"],
};
