import { headers } from "next/headers";
import { db, type PageRow, type QuestionRow } from "./db";

export async function getPage(slug: string): Promise<PageRow | null> {
  const sql = await db();
  const rows = (await sql`SELECT id, slug, name, owner_hash, message FROM pages WHERE slug = ${slug} LIMIT 1`) as PageRow[];
  return rows[0] ?? null;
}

export async function getQuestions(pageId: string): Promise<QuestionRow[]> {
  const sql = await db();
  return (await sql`SELECT id, position, text, hint, kind, options FROM questions
    WHERE page_id = ${pageId} AND deleted_at IS NULL ORDER BY position, id`) as QuestionRow[];
}

export type ResultQuestion = QuestionRow & { answers: string[] };

export async function getResults(pageId: string): Promise<{ total: number; questions: ResultQuestion[] }> {
  const sql = await db();
  const [questions, answers, count] = await Promise.all([
    getQuestions(pageId),
    sql`SELECT a.question_id, a.text FROM answers a
        JOIN responses r ON r.id = a.response_id
        WHERE r.page_id = ${pageId} ORDER BY r.created_at DESC, a.id DESC` as Promise<{ question_id: string; text: string }[]>,
    sql`SELECT count(*)::int AS n FROM responses WHERE page_id = ${pageId}` as Promise<{ n: number }[]>,
  ]);
  const byQuestion = new Map<string, string[]>();
  for (const a of answers) {
    const list = byQuestion.get(String(a.question_id)) ?? [];
    list.push(a.text);
    byQuestion.set(String(a.question_id), list);
  }
  return {
    total: count[0]?.n ?? 0,
    questions: questions.map((q) => ({ ...q, id: String(q.id), answers: byQuestion.get(String(q.id)) ?? [] })),
  };
}

/** The site's own origin, from the incoming request, for building share links. */
export async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export function slugify(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30);
}
