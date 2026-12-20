"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { submitAnswers } from "@/app/actions";
import { LIMITS } from "@/lib/content";
import { Back, Faceless } from "./icons";

type Q = { id: string; text: string; hint: string | null; kind: "text" | "choice"; options: string[] };
type Props = { slug: string; name: string; questions: Q[] };

const OFFLINE = "Couldn't send. Check your internet and tap Send again.";

// The browser may block storage (private mode, in-app browsers): the flow still works without it.
function load<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function keep(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
function newSendId() {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  }
}

export default function AnswerFlow({ slug, name, questions }: Props) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const box = useRef<HTMLTextAreaElement>(null);
  const sending = useRef(false);
  const sendId = useRef<string | null>(null);
  const restored = useRef(false);
  const draftKey = `hmgb:draft:${slug}`;
  const sentKey = `hmgb:sent:${slug}`;

  // Refreshing, or leaving and coming back, keeps what was typed. Sending once is remembered.
  useEffect(() => {
    if (load<boolean>(sentKey)) setDone(true);
    const draft = load<{ index: number; answers: Record<string, string>; sendId?: string }>(draftKey);
    if (draft) {
      const ids = new Set(questions.map((x) => x.id));
      const kept = Object.fromEntries(Object.entries(draft.answers ?? {}).filter(([id, a]) => ids.has(id) && typeof a === "string"));
      setAnswers(kept);
      setIndex(Math.min(Math.max(0, Number(draft.index) || 0), Math.max(0, questions.length - 1)));
      if (draft.sendId) sendId.current = draft.sendId;
    }
    restored.current = true;
  }, [draftKey, sentKey, questions]);

  useEffect(() => {
    if (!restored.current || done) return;
    keep(draftKey, { index, answers, sendId: sendId.current ?? undefined });
  }, [draftKey, index, answers, done]);

  const q = questions[index];
  const last = index === questions.length - 1;
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  useEffect(() => {
    box.current?.focus({ preventScroll: true });
  }, [index]);

  function send(skipCurrent = false) {
    if (sending.current) return;
    const list = Object.entries(answers)
      .filter(([questionId, text]) => !(skipCurrent && questionId === q.id) && text.trim())
      .map(([questionId, text]) => ({ questionId, text }));
    if (list.length === 0) {
      setError("Answer at least one question before sending.");
      return;
    }
    setError(null);
    sending.current = true;
    if (!sendId.current) {
      sendId.current = newSendId();
      keep(draftKey, { index, answers, sendId: sendId.current });
    }
    const id = sendId.current;
    start(async () => {
      try {
        const res = await submitAnswers(slug, list, id);
        if ("error" in res && res.error) setError(res.error);
        else {
          keep(sentKey, true);
          keep(draftKey, null);
          setDone(true);
        }
      } catch {
        setError(OFFLINE);
      } finally {
        sending.current = false;
      }
    });
  }

  function next() {
    if (last) send();
    else { setError(null); setIndex(index + 1); }
  }

  function skip() {
    if (last) send(true);
    else { setError(null); setIndex(index + 1); }
  }

  if (done) {
    return (
      <main className="screen">
        <div className="brand">help me get better</div>
        <h1 className="h1">Sent to {name}.</h1>
        <p className="body muted">Thanks for being honest.</p>
        <div className="spacer" />
        <Link href="/" className="btn btn-accent">Ask your friends too</Link>
      </main>
    );
  }

  if (!q) {
    return (
      <main className="screen">
        <div className="brand">help me get better</div>
        <h1 className="h1">No questions here yet.</h1>
      </main>
    );
  }

  const hasAnswer = (answers[q.id] ?? "").trim().length > 0;

  return (
    <main className="screen">
      <div className="row" style={{ gap: 16 }}>
        <button type="button" className="icon-btn" aria-label="Previous question" disabled={index === 0} onClick={() => { setError(null); setIndex(index - 1); }}>
          <Back />
        </button>
        <div
          className="progress"
          role="progressbar"
          aria-label="Progress"
          aria-valuemin={1}
          aria-valuemax={questions.length}
          aria-valuenow={index + 1}
        >
          <div style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
        </div>
      </div>

      <div className="row" style={{ alignItems: "flex-start", marginTop: 16 }}>
        <div className="avatar avatar-owner" role="img" aria-label={name}>{initial}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
          <h1 className="h2">{q.text}</h1>
          {q.hint && <p className="body muted">{q.hint}</p>}
        </div>
      </div>

      <div className="row" style={{ alignItems: "flex-start" }}>
        <div className="avatar avatar-anon" role="img" aria-label="You, with no name or photo"><Faceless /></div>
        {q.kind === "choice" ? (
          <div role="radiogroup" aria-label="Pick one" style={{ display: "flex", flexDirection: "column", gap: 10, flexGrow: 1, minWidth: 0 }}>
            {q.options.map((opt) => {
              const picked = answers[q.id] === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  role="radio"
                  aria-checked={picked}
                  className={`choice${picked ? " choice-picked" : ""}`}
                  onClick={() => setAnswers({ ...answers, [q.id]: picked ? "" : opt })}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <label htmlFor="answer" className="sr-only">Your answer</label>
            <textarea
              key={q.id}
              id="answer"
              ref={box}
              className="field"
              style={{ flexGrow: 1, minWidth: 0, minHeight: 160 }}
              placeholder="Type your answer"
              maxLength={LIMITS.answer}
              value={answers[q.id] ?? ""}
              onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
            />
          </>
        )}
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      <div className="spacer" />
      <div className="grid-2">
        <button type="button" className="btn btn-card" onClick={skip} disabled={pending}>
          Skip
        </button>
        <button type="button" className="btn btn-ink" onClick={next} disabled={pending || !hasAnswer}>
          {pending ? "Sending" : last ? "Send" : "Next"}
        </button>
      </div>
    </main>
  );
}
