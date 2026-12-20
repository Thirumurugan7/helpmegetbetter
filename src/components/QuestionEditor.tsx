"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { saveQuestions, type EditableQuestion } from "@/app/actions";
import { DEFAULT_QUESTIONS, LIMITS } from "@/lib/content";
import { Back, Down, Plus, Trash, Up } from "./icons";

type Item = EditableQuestion & { key: string };
let counter = 0;
const key = () => `k${++counter}`;

export default function QuestionEditor({ slug, initial }: { slug: string; initial: EditableQuestion[] }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>(initial.map((q) => ({ ...q, key: key() })));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const listEnd = useRef<HTMLDivElement>(null);

  function update(i: number, text: string) {
    setItems(items.map((it, j) => (j === i ? { ...it, text } : it)));
  }
  function move(i: number, by: number) {
    const next = [...items];
    const [it] = next.splice(i, 1);
    next.splice(i + by, 0, it);
    setItems(next);
  }
  function remove(i: number) {
    setItems(items.filter((_, j) => j !== i));
  }
  function add() {
    if (items.length >= LIMITS.questions) return;
    setItems([...items, { id: null, text: "", hint: null, key: key() }]);
    setTimeout(() => {
      listEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      const boxes = document.querySelectorAll<HTMLTextAreaElement>("textarea[data-q]");
      boxes[boxes.length - 1]?.focus();
    }, 0);
  }
  function reset() {
    setItems(DEFAULT_QUESTIONS.map((q) => ({ id: null, text: q.text, hint: q.hint ?? null, key: key() })));
  }
  function save() {
    setError(null);
    start(async () => {
      const res = await saveQuestions(slug, items.map(({ id, text, hint }) => ({ id, text, hint })));
      if ("error" in res && res.error) setError(res.error);
      else {
        // Show exactly what was saved (with real ids), so coming back never re-adds anything.
        if ("questions" in res && res.questions) setItems(res.questions.map((q) => ({ ...q, key: key() })));
        router.refresh();
        router.push(`/${slug}`);
      }
    });
  }

  return (
    <main className="screen">
      <div className="row">
        <Link href={`/${slug}`} className="icon-btn" aria-label="Back to your answers"><Back /></Link>
        <h1 className="h2">Your questions</h1>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {items.map((it, i) => (
          <div key={it.key} className="card" style={{ display: "flex", flexDirection: "column", gap: 10, padding: 14 }}>
            <label htmlFor={`q-${it.key}`} className="sr-only">Question {i + 1}</label>
            <textarea
              id={`q-${it.key}`}
              data-q
              className="field"
              style={{ background: "var(--ground)", padding: "12px 14px" }}
              rows={2}
              maxLength={LIMITS.question}
              placeholder="Write a question"
              value={it.text}
              onChange={(e) => update(i, e.target.value)}
            />
            <div className="row between">
              <span className="label muted">{i + 1}</span>
              <div className="row" style={{ gap: 6 }}>
                <button type="button" className="icon-btn" style={{ background: "var(--ground)" }} aria-label={`Move question ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}><Up /></button>
                <button type="button" className="icon-btn" style={{ background: "var(--ground)" }} aria-label={`Move question ${i + 1} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)}><Down /></button>
                <button type="button" className="icon-btn" style={{ background: "var(--ground)" }} aria-label={`Delete question ${i + 1}`} onClick={() => remove(i)}><Trash /></button>
              </div>
            </div>
          </div>
        ))}
        <div ref={listEnd} />
      </div>

      <button type="button" className="btn btn-card" onClick={add} disabled={items.length >= LIMITS.questions}>
        <Plus />Add a question
      </button>
      <button type="button" className="btn" style={{ background: "transparent", color: "var(--muted)", minHeight: 44 }} onClick={reset}>
        Use the default questions
      </button>

      {error && <p className="error" role="alert">{error}</p>}
      <div style={{ position: "sticky", bottom: 16 }}>
        <button type="button" className="btn btn-accent" style={{ width: "100%" }} onClick={save} disabled={pending}>
          {pending ? "Saving" : "Save questions"}
        </button>
      </div>
    </main>
  );
}
