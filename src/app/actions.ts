"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { DEFAULT_MESSAGE, DEFAULT_QUESTIONS, LIMITS, RESERVED_SLUGS } from "@/lib/content";
import { hashToken, isOwnerOf, newToken, readOwnerCookie, setOwnerCookie, tokenMatches } from "@/lib/owner";
import { getPage, slugify } from "@/lib/pages";

export type CreateState = { error?: string };

export async function createPage(_prev: CreateState, form: FormData): Promise<CreateState> {
  const name = String(form.get("name") ?? "").trim().slice(0, LIMITS.name);
  if (!name) return { error: "Type your name first." };

  const sql = await db();

  // This browser already has a page: go to it instead of making a second one.
  const existing = await readOwnerCookie();
  if (existing) {
    const page = await getPage(existing.slug);
    if (page && tokenMatches(existing.token, page.owner_hash)) redirect(`/${page.slug}`);
  }

  let base = slugify(name);
  if (!base || RESERVED_SLUGS.has(base)) base = `me-${randomBytes(3).toString("hex")}`;

  const token = newToken();
  let slug = base;
  let pageId: string | null = null;
  for (let n = 1; n <= 50 && !pageId; n++) {
    slug = n === 1 ? base : `${base}-${n}`;
    const rows = (await sql`INSERT INTO pages (slug, name, owner_hash, message)
      VALUES (${slug}, ${name}, ${hashToken(token)}, ${DEFAULT_MESSAGE})
      ON CONFLICT (slug) DO NOTHING RETURNING id`) as { id: string }[];
    if (rows[0]) pageId = String(rows[0].id);
  }
  if (!pageId) return { error: "Something went wrong. Try again." };

  const texts = DEFAULT_QUESTIONS.map((q) => q.text);
  const hints = DEFAULT_QUESTIONS.map((q) => q.hint ?? null);
  const positions = DEFAULT_QUESTIONS.map((_, i) => i);
  await sql`INSERT INTO questions (page_id, position, text, hint)
    SELECT ${pageId}, p, t, h FROM unnest(${positions}::int[], ${texts}::text[], ${hints}::text[]) AS x(p, t, h)`;

  await setOwnerCookie(slug, token);
  redirect(`/${slug}?new=1`);
}

async function ownedPage(slug: string) {
  const page = await getPage(slug);
  if (!page || !(await isOwnerOf(page))) throw new Error("Not allowed");
  return page;
}

export async function updateMessage(slug: string, message: string) {
  const page = await ownedPage(slug);
  const clean = message.trim().slice(0, LIMITS.message) || DEFAULT_MESSAGE;
  const sql = await db();
  await sql`UPDATE pages SET message = ${clean} WHERE id = ${page.id}`;
  revalidatePath(`/${slug}`);
  return clean;
}

export type EditableQuestion = { id: string | null; text: string; hint: string | null };

export async function saveQuestions(slug: string, list: EditableQuestion[]) {
  const page = await ownedPage(slug);
  const sql = await db();
  const clean = list
    .map((q) => ({ ...q, text: q.text.trim().slice(0, LIMITS.question) }))
    .filter((q) => q.text)
    .slice(0, LIMITS.questions);
  if (clean.length === 0) return { error: "Keep at least one question." };

  const current = (await sql`SELECT id, text FROM questions WHERE page_id = ${page.id} AND deleted_at IS NULL`) as { id: string; text: string }[];
  const currentById = new Map(current.map((q) => [String(q.id), q.text]));
  const keep = new Set<string>();

  for (let i = 0; i < clean.length; i++) {
    const q = clean[i];
    if (q.id && currentById.has(q.id)) {
      keep.add(q.id);
      const changed = currentById.get(q.id) !== q.text;
      if (changed) {
        await sql`UPDATE questions SET position = ${i}, text = ${q.text}, hint = NULL WHERE id = ${q.id}`;
      } else {
        await sql`UPDATE questions SET position = ${i} WHERE id = ${q.id}`;
      }
    } else {
      await sql`INSERT INTO questions (page_id, position, text) VALUES (${page.id}, ${i}, ${q.text})`;
    }
  }
  const removed = [...currentById.keys()].filter((id) => !keep.has(id));
  if (removed.length) {
    await sql`UPDATE questions SET deleted_at = now() WHERE id = ANY(${removed}::bigint[])`;
  }
  revalidatePath(`/${slug}`);
  revalidatePath(`/${slug}/questions`);
  const after = (await sql`SELECT id, text, hint FROM questions
    WHERE page_id = ${page.id} AND deleted_at IS NULL ORDER BY position, id`) as { id: string; text: string; hint: string | null }[];
  return { ok: true as const, questions: after.map((q) => ({ id: String(q.id), text: q.text, hint: q.hint })) };
}

export async function submitAnswers(slug: string, answers: { questionId: string; text: string }[]) {
  const page = await getPage(slug);
  if (!page) return { error: "This link doesn't exist anymore." };
  const sql = await db();
  const valid = new Set(
    ((await sql`SELECT id FROM questions WHERE page_id = ${page.id} AND deleted_at IS NULL`) as { id: string }[]).map((q) => String(q.id)),
  );
  const clean = answers
    .map((a) => ({ questionId: String(a.questionId), text: String(a.text ?? "").trim().slice(0, LIMITS.answer) }))
    .filter((a) => a.text && valid.has(a.questionId));
  if (clean.length === 0) return { error: "Answer at least one question." };

  const res = (await sql`INSERT INTO responses (page_id) VALUES (${page.id}) RETURNING id`) as { id: string }[];
  const responseId = res[0].id;
  await sql`INSERT INTO answers (response_id, question_id, text)
    SELECT ${responseId}, q, t FROM unnest(${clean.map((a) => a.questionId)}::bigint[], ${clean.map((a) => a.text)}::text[]) AS x(q, t)`;
  return { ok: true as const };
}
