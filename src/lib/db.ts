import { neon } from "@neondatabase/serverless";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Sql = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<any[]>;

let client: Sql | null = null;
let ready: Promise<void> | null = null;

function connectionString(): string {
  // Vercel's Neon integration may prefix the variable names (e.g. STORAGE_DATABASE_URL).
  const url =
    process.env.DATABASE_URL ??
    process.env.POSTGRES_URL ??
    Object.entries(process.env).find(([k, v]) => v && /(^|_)(DATABASE_URL|POSTGRES_URL)$/.test(k))?.[1];
  if (!url) {
    throw new Error("DATABASE_URL is not set. Connect a Neon database to this project.");
  }
  return url;
}

function getClient(): Sql {
  if (client) return client;
  const url = connectionString();
  const host = new URL(url).hostname;
  if (host === "localhost" || host === "127.0.0.1") {
    // Local development and tests: a plain Postgres server.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pool } = require("pg") as typeof import("pg");
    const pool = new Pool({ connectionString: url, max: 5 });
    client = (strings, ...values) =>
      pool.query(strings.reduce((acc, part, i) => acc + "$" + i + part), values).then((r) => r.rows);
  } else {
    client = neon(url) as unknown as Sql;
  }
  return client;
}

async function migrate() {
  const sql = getClient();
  await sql`CREATE TABLE IF NOT EXISTS pages (
    id BIGSERIAL PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    owner_hash TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS questions (
    id BIGSERIAL PRIMARY KEY,
    page_id BIGINT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
    position INT NOT NULL,
    text TEXT NOT NULL,
    hint TEXT,
    deleted_at TIMESTAMPTZ
  )`;
  await sql`CREATE INDEX IF NOT EXISTS questions_page_idx ON questions(page_id, position)`;
  await sql`ALTER TABLE questions ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'text'`;
  await sql`ALTER TABLE questions ADD COLUMN IF NOT EXISTS options JSONB NOT NULL DEFAULT '[]'::jsonb`;
  await sql`CREATE TABLE IF NOT EXISTS responses (
    id BIGSERIAL PRIMARY KEY,
    page_id BIGINT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS responses_page_idx ON responses(page_id)`;
  await sql`CREATE TABLE IF NOT EXISTS answers (
    id BIGSERIAL PRIMARY KEY,
    response_id BIGINT NOT NULL REFERENCES responses(id) ON DELETE CASCADE,
    question_id BIGINT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    text TEXT NOT NULL
  )`;
  await sql`CREATE INDEX IF NOT EXISTS answers_question_idx ON answers(question_id)`;
  await sql`ALTER TABLE responses ADD COLUMN IF NOT EXISTS client_id TEXT`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS responses_client_idx ON responses(client_id)`;
}

/** Returns the SQL client after making sure the tables exist (runs once per server instance). */
export async function db() {
  const sql = getClient();
  if (!ready) {
    ready = migrate().catch((err) => {
      ready = null;
      throw err;
    });
  }
  await ready;
  return sql;
}

export type PageRow = {
  id: string;
  slug: string;
  name: string;
  owner_hash: string;
  message: string;
};

export type QuestionRow = {
  id: string;
  position: number;
  text: string;
  hint: string | null;
  kind: "text" | "choice";
  options: string[];
};
