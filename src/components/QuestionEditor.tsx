"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveQuestions, type EditableQuestion } from "@/app/actions";
import { DEFAULT_QUESTIONS, LIMITS, type QuestionKind } from "@/lib/content";
import { Back, Close, Down, Plus, Trash, Up } from "./icons";

type Item = EditableQuestion & { key: string };
let counter = 0;
const key = () => `k${++counter}`;

export default function QuestionEditor({ slug, initial }: { slug: string; initial: EditableQuestion[] }) {
  const [items, setItems] = useState<Item[]>(initial.map((q) => ({ ...q, key: key() })));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const listEnd = useRef<HTMLDivElement>(null);
  const snapshot = (list: EditableQuestion[]) =>
    JSON.stringify(list.map(({ id, text, kind, options }) => ({ id, text, kind, options: kind === "choice" ? options : [] })));
  const [savedState, setSavedState] = useState(() => snapshot(initial));
  const dirty = snapshot(items) !== savedState;
  const leaving = useRef(false);

  // Closing the tab or tapping back with unsaved changes asks first.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (leaving.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function patch(i: number, change: Partial<Item>) {
    setItems(items.map((it, j) => (j === i ? { ...it, ...change } : it)));
  }
  function setKind(i: number, kind: QuestionKind) {
    const it = items[i];
    const options = kind === "choice" && it.options.length < 2 ? [...it.options, ...Array(2 - it.options.length).fill("")] : it.options;
    patch(i, { kind, options });
  }
  function setOption(i: number, o: number, value: string) {
    patch(i, { options: items[i].options.map((x, k) => (k === o ? value : x)) });
  }
  function addOption(i: number) {
    if (items[i].options.length >= LIMITS.options) return;
    patch(i, { options: [...items[i].options, ""] });
  }
  function removeOption(i: number, o: number) {
    patch(i, { options: items[i].options.filter((_, k) => k !== o) });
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
    setItems([...items, { id: null, text: "", hint: null, kind: "text", options: [], key: key() }]);
    setTimeout(() => {
      listEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      const boxes = document.querySelectorAll<HTMLTextAreaElement>("textarea[data-q]");
      boxes[boxes.length - 1]?.focus();
    }, 0);
  }
  function reset() {
    setItems(
      DEFAULT_QUESTIONS.map((q) => ({
        id: null,
        text: q.text,
        hint: q.hint ?? null,
        kind: q.options ? ("choice" as const) : ("text" as const),
        options: q.options ?? [],
        key: key(),
      })),
    );
  }
  function save() {
    if (pending) return;
    setError(null);
    start(async () => {
      try {
        const res = await saveQuestions(slug, items.map(({ id, text, hint, kind, options }) => ({ id, text, hint, kind, options })));
        if ("error" in res && res.error) setError(res.error);
        else {
          // Show exactly what was saved (with real ids), so coming back never re-adds anything.
          if ("questions" in res && res.questions) {
            setItems(res.questions.map((q) => ({ ...q, key: key() })));
            setSavedState(snapshot(res.questions));
          }
          // One full page load: always shows fresh answers, and nothing can cancel it halfway.
          leaving.current = true;
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a client navigation raced with the refresh and got cancelled on the live server
          window.location.assign(`/${slug}`);
        }
      } catch {
        setError("Couldn't save. Check your internet and try again.");
      }
    });
  }

  const soft = { background: "var(--ground)" };

  return (
    <main className="screen">
      <div className="row">
        <Link
          href={`/${slug}`}
          className="icon-btn"
          aria-label="Back to your answers"
          onClick={(e) => {
            if (dirty && !window.confirm("Leave without saving your changes?")) e.preventDefault();
          }}
        >
          <Back />
        </Link>
        <h1 className="h2">Your questions</h1>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {items.map((it, i) => (
          <div key={it.key} className="card" style={{ display: "flex", flexDirection: "column", gap: 10, padding: 14 }}>
            <div className="seg" role="group" aria-label={`Answer type for question ${i + 1}`}>
              <button type="button" aria-pressed={it.kind === "text"} onClick={() => setKind(i, "text")}>Text</button>
              <button type="button" aria-pressed={it.kind === "choice"} onClick={() => setKind(i, "choice")}>Choice</button>
            </div>
            <label htmlFor={`q-${it.key}`} className="sr-only">Question {i + 1}</label>
            <textarea
              id={`q-${it.key}`}
              data-q
              className="field"
              style={{ ...soft, padding: "12px 14px" }}
              rows={2}
              maxLength={LIMITS.question}
              placeholder="Write a question"
              value={it.text}
              onChange={(e) => patch(i, { text: e.target.value })}
            />
            {it.kind === "choice" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {it.options.map((opt, o) => (
                  <div key={o} className="row" style={{ gap: 8 }}>
                    <label htmlFor={`o-${it.key}-${o}`} className="sr-only">Question {i + 1}, option {o + 1}</label>
                    <input
                      id={`o-${it.key}-${o}`}
                      data-o
                      className="field"
                      style={{ ...soft, padding: "10px 14px", flexGrow: 1, minWidth: 0 }}
                      maxLength={LIMITS.option}
                      placeholder={`Option ${o + 1}`}
                      value={opt}
                      onChange={(e) => setOption(i, o, e.target.value)}
                    />
                    <button
                      type="button"
                      className="icon-btn"
                      style={soft}
                      aria-label={`Remove option ${o + 1} of question ${i + 1}`}
                      disabled={it.options.length <= 2}
                      onClick={() => removeOption(i, o)}
                    >
                      <Close size={16} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-small"
                  style={{ ...soft, color: "var(--ink)", alignSelf: "flex-start" }}
                  onClick={() => addOption(i)}
                  disabled={it.options.length >= LIMITS.options}
                >
                  <Plus size={16} />Add option
                </button>
              </div>
            )}
            <div className="row between">
              <span className="label muted">{i + 1}</span>
              <div className="row" style={{ gap: 6 }}>
                <button type="button" className="icon-btn" style={soft} aria-label={`Move question ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}><Up /></button>
                <button type="button" className="icon-btn" style={soft} aria-label={`Move question ${i + 1} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)}><Down /></button>
                <button type="button" className="icon-btn" style={soft} aria-label={`Delete question ${i + 1}`} onClick={() => remove(i)}><Trash /></button>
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
