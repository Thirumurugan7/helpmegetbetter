import { cookies } from "next/headers";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const OWNER_COOKIE = "hmgb_owner";
const ONE_YEAR = 60 * 60 * 24 * 365;

export function newToken() {
  return randomBytes(24).toString("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export const OWNER_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: ONE_YEAR,
};

export async function setOwnerCookie(slug: string, token: string) {
  const store = await cookies();
  store.set(OWNER_COOKIE, `${slug}.${token}`, OWNER_COOKIE_OPTIONS);
}

/** Reads the owner cookie: which page this browser owns, and the raw token. */
export async function readOwnerCookie(): Promise<{ slug: string; token: string } | null> {
  const store = await cookies();
  const raw = store.get(OWNER_COOKIE)?.value;
  if (!raw) return null;
  const dot = raw.lastIndexOf(".");
  if (dot <= 0) return null;
  return { slug: raw.slice(0, dot), token: raw.slice(dot + 1) };
}

export function tokenMatches(token: string, ownerHash: string) {
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(ownerHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function isOwnerOf(page: { slug: string; owner_hash: string }) {
  const owner = await readOwnerCookie();
  return !!owner && owner.slug === page.slug && tokenMatches(owner.token, page.owner_hash);
}
