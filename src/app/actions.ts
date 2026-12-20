"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { DEFAULT_MESSAGE, DEFAULT_QUESTIONS, LIMITS, RESERVED_SLUGS, type QuestionData } from "@/lib/content";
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
  const kinds = DEFAULT_QUESTIONS.map((q) => (q.options ? "choice" : "text"));
  const options = DEFAULT_QUESTIONS.map((q) => JSON.stringify(q.options ?? []));
  await sql`INSERT INTO questions (page_id, position, text, hint, kind, options)
    SELECT ${pageId}, p, t, h, k, o::jsonb
    FROM unnest(${positions}::int[], ${texts}::text[], ${hints}::text[], ${kinds}::text[], ${options}::text[]) AS x(p, t, h, k, o)`;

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
  // No revalidatePath here: it would re-render the open page, and right after the link is made
  // that swaps the share screen for the answers page mid-edit. Owner pages render fresh on every visit.
  return clean;
}

export type EditableQuestion = QuestionData;

export async function saveQuestions(slug: string, list: EditableQuestion[]) {
  const page = await ownedPage(slug);
  const sql = await db();
  // Numbers in messages match what the owner sees on screen, so check before dropping blank questions.
  const shaped = list.slice(0, LIMITS.questions).map((q) => {
    const kind = q.kind === "choice" ? ("choice" as const) : ("text" as const);
    const options =
      kind === "choice"
        ? (q.options ?? []).map((o) => String(o).replace(/\s+/g, " ").trim().slice(0, LIMITS.option)).filter(Boolean).slice(0, LIMITS.options)
        : [];
    return { id: q.id, text: String(q.text ?? "").trim().slice(0, LIMITS.question), hint: q.hint ?? null, kind, options };
  });
  for (let i = 0; i < shaped.length; i++) {
    const q = shaped[i];
    if (!q.text && q.options.length > 0) return { error: `Question ${i + 1} has options but no question. Write it or delete it.` };
    if (!q.text) continue;
    if (q.kind === "choice" && q.options.length < 2) return { error: `Question ${i + 1} needs at least two options.` };
    const seen = new Set<string>();
    for (const o of q.options) {
      const k = o.toLowerCase();
      if (seen.has(k)) return { error: `Question ${i + 1} has "${o}" twice. Change or remove one.` };
      seen.add(k);
    }
  }
  const clean = shaped.filter((q) => q.text);
  if (clean.length === 0) return { error: "Keep at least one question." };

  const current = (await sql`SELECT id, text, kind, options FROM questions WHERE page_id = ${page.id} AND deleted_at IS NULL`) as {
    id: string;
    text: string;
    kind: string;
    options: string[];
  }[];
  const currentById = new Map(current.map((q) => [String(q.id), q]));
  const keep = new Set<string>();

  for (let i = 0; i < clean.length; i++) {
    const q = clean[i];
    const opts = JSON.stringify(q.options);
    const old = q.id ? currentById.get(q.id) : undefined;
    if (q.id && old) {
      keep.add(q.id);
      const changed = old.text !== q.text || old.kind !== q.kind || JSON.stringify(old.options ?? []) !== opts;
      if (changed) {
        const hint = old.text === q.text ? q.hint : null;
        await sql`UPDATE questions SET position = ${i}, text = ${q.text}, hint = ${hint}, kind = ${q.kind}, options = ${opts}::jsonb WHERE id = ${q.id}`;
      } else {
        await sql`UPDATE questions SET position = ${i} WHERE id = ${q.id}`;
      }
    } else {
      await sql`INSERT INTO questions (page_id, position, text, kind, options) VALUES (${page.id}, ${i}, ${q.text}, ${q.kind}, ${opts}::jsonb)`;
    }
  }
  const removed = [...currentById.keys()].filter((id) => !keep.has(id));
  if (removed.length) {
    await sql`UPDATE questions SET deleted_at = now() WHERE id = ANY(${removed}::bigint[])`;
  }
  revalidatePath(`/${slug}`);
  revalidatePath(`/${slug}/questions`);
  const after = (await sql`SELECT id, text, hint, kind, options FROM questions
    WHERE page_id = ${page.id} AND deleted_at IS NULL ORDER BY position, id`) as {
    id: string;
    text: string;
    hint: string | null;
    kind: "text" | "choice";
    options: string[];
  }[];
  return {
    ok: true as const,
    questions: after.map((q) => ({ id: String(q.id), text: q.text, hint: q.hint, kind: q.kind, options: q.options ?? [] })),
  };
}

export async function submitAnswers(slug: string, answers: { questionId: string; text: string }[], clientId?: string) {
  const page = await getPage(slug);
  if (!page) return { error: "This link doesn't exist anymore." };
  const sql = await db();
  const rows = (await sql`SELECT id, kind, options FROM questions WHERE page_id = ${page.id} AND deleted_at IS NULL`) as {
    id: string;
    kind: string;
    options: string[];
  }[];
  const byId = new Map(rows.map((q) => [String(q.id), q]));
  const clean = answers
    .map((a) => ({ questionId: String(a.questionId), text: String(a.text ?? "").trim().slice(0, LIMITS.answer) }))
    .filter((a) => {
      const q = byId.get(a.questionId);
      if (!q || !a.text) return false;
      return q.kind !== "choice" || (q.options ?? []).includes(a.text);
    })
    .filter((a, i, all) => all.findIndex((b) => b.questionId === a.questionId) === i);
  if (clean.length === 0) return { error: "Answer at least one question." };

  // The same send arriving twice (double tap, retry after a dropped connection) is stored once.
  const cid = typeof clientId === "string" && /^[A-Za-z0-9-]{8,64}$/.test(clientId) ? clientId : null;
  // One statement, so a response is never stored without its answers.
  await sql`WITH r AS (
      INSERT INTO responses (page_id, client_id) VALUES (${page.id}, ${cid})
      ON CONFLICT (client_id) DO NOTHING RETURNING id
    )
    INSERT INTO answers (response_id, question_id, text)
    SELECT r.id, x.q, x.t FROM r,
      unnest(${clean.map((a) => a.questionId)}::bigint[], ${clean.map((a) => a.text)}::text[]) AS x(q, t)`;
  return { ok: true as const };
}
