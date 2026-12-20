import { NextResponse, type NextRequest } from "next/server";

/** Coming back to the home page on the same phone: go straight to your own link. */
export function proxy(request: NextRequest) {
  const raw = request.cookies.get("hmgb_owner")?.value;
  const dot = raw ? raw.lastIndexOf(".") : -1;
  if (raw && dot > 0) {
    const slug = raw.slice(0, dot);
    if (/^[a-z0-9-]{1,40}$/.test(slug)) return NextResponse.redirect(new URL(`/${slug}`, request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: "/" };
