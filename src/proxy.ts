import { NextResponse, type NextRequest } from "next/server";
import { OWNER_COOKIE, tokenMatches } from "@/lib/owner";
import { getPage } from "@/lib/pages";

/** Characters people drag along when they copy a link out of a chat: spaces, full stops, brackets, quotes. */
const TRAILING_JUNK = /[\s.,!?;:)\]}>'"’”]+$/;

const OLD_HOST = "helpmegetbetter.vercel.app";
const HOME_HOST = "helpmegetbetter.xyz";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // The old address keeps working: it forwards to the real domain, so every shared link uses helpmegetbetter.xyz.
  if (request.headers.get("host") === OLD_HOST) {
    return NextResponse.redirect(`https://${HOME_HOST}${pathname}${search}`, 308);
  }

  if (pathname === "/") {
    // Coming back on the same phone: go straight to your own link, but only if the cookie really owns a page.
    const raw = request.cookies.get(OWNER_COOKIE)?.value;
    const dot = raw ? raw.lastIndexOf(".") : -1;
    if (!raw || dot <= 0) return NextResponse.next();
    const slug = raw.slice(0, dot);
    const page = /^[a-z0-9-]{1,40}$/.test(slug) ? await getPage(slug).catch(() => null) : null;
    if (page && tokenMatches(raw.slice(dot + 1), page.owner_hash)) {
      return NextResponse.redirect(new URL(`/${page.slug}`, request.url));
    }
    const res = NextResponse.next();
    res.cookies.delete(OWNER_COOKIE);
    return res;
  }

  // "/Thiru", "/thiru." or "/thiru%20" all mean "/thiru".
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length !== 1) return NextResponse.next();
  let segment: string;
  try {
    segment = decodeURIComponent(segments[0]);
  } catch {
    return NextResponse.next();
  }
  const clean = segment.trim().replace(TRAILING_JUNK, "").toLowerCase();
  if (clean && clean !== segments[0] && /^[a-z0-9-]{1,40}$/.test(clean)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${clean}`;
    return NextResponse.redirect(url, 308);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/|fonts/|favicon\\.ico$|robots\\.txt$|sitemap\\.xml$).*)"],
};
