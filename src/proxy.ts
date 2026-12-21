import { NextResponse, type NextRequest } from "next/server";
import { OWNER_COOKIE, OWNER_COOKIE_OPTIONS, tokenMatches } from "@/lib/owner";
import { getPage } from "@/lib/pages";
import { detectInApp, escapePage } from "@/lib/inapp";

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

  const inApp = detectInApp(request.headers.get("user-agent"));

  // Arriving in the real browser from the in-app escape screen: take over the page this person owns there.
  const claim = request.nextUrl.searchParams.get("claim");
  if (claim && !inApp) {
    const clean = request.nextUrl.clone();
    clean.searchParams.delete("claim");
    const owned = await ownedBy(claim);
    const res = NextResponse.redirect(clean, 303);
    if (owned) res.cookies.set(OWNER_COOKIE, claim, OWNER_COOKIE_OPTIONS);
    return res;
  }

  // Inside Instagram, X, Facebook and other app browsers the site does not run: it sends people to their own browser.
  if (inApp && isPageView(request)) {
    const target = request.nextUrl.clone();
    target.searchParams.delete("claim");
    if (request.headers.get("host") === HOME_HOST) {
      target.protocol = "https:";
      target.host = HOME_HOST;
      target.port = "";
    }
    // Someone who already made a page inside this app keeps it: the link carries their ownership across.
    const raw = request.cookies.get(OWNER_COOKIE)?.value;
    const owned = raw ? await ownedBy(raw) : null;
    if (raw && owned && (pathname === "/" || pathname.toLowerCase() === `/${owned}`)) {
      target.pathname = `/${owned}`;
      target.searchParams.set("claim", raw);
    }
    return new NextResponse(escapePage(target.toString(), inApp), {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", vary: "user-agent" },
    });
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

/** A full page load in a browser tab, as opposed to images, server actions or link-preview fetches. */
function isPageView(request: NextRequest) {
  if (request.method !== "GET") return false;
  if (request.headers.get("next-action") || request.headers.get("rsc")) return false;
  const { pathname } = request.nextUrl;
  if (/\/(opengraph-image|story)(\/|$)/.test(pathname)) return false;
  return (request.headers.get("accept") ?? "").includes("text/html");
}

/** The slug an owner cookie value ("slug.token") really owns, or null. */
async function ownedBy(raw: string): Promise<string | null> {
  const dot = raw.lastIndexOf(".");
  if (dot <= 0) return null;
  const slug = raw.slice(0, dot);
  if (!/^[a-z0-9-]{1,40}$/.test(slug)) return null;
  const page = await getPage(slug).catch(() => null);
  return page && tokenMatches(raw.slice(dot + 1), page.owner_hash) ? page.slug : null;
}

export const config = {
  matcher: ["/((?!_next/|fonts/|favicon\\.ico$|robots\\.txt$|sitemap\\.xml$).*)"],
};
