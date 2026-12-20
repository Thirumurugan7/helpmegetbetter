"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ShareBlock from "./ShareBlock";
import { Back, Close, Faceless, Forward, ListEdit, ShareUp } from "./icons";

type Q = { id: string; text: string; hint: string | null; kind: "text" | "choice"; options: string[]; answers: string[] };
type Props = { slug: string; url: string; message: string; total: number; questions: Q[] };

export default function Dashboard({ slug, url, message, total, questions }: Props) {
  const firstAnswered = Math.max(0, questions.findIndex((q) => q.answers.length > 0));
  const [index, setIndex] = useState(firstAnswered);
  const [sheet, setSheet] = useState(false);
  const q = questions[index];
  // Picks for options that were renamed or removed, and written answers from before a question became a choice.
  const earlier = q && q.kind === "choice" ? q.answers.filter((a) => !q.options.includes(a)) : [];

  return (
    <main className="screen">
      <div className="row between">
        <div className="brand">help me get better</div>
        <div className="row" style={{ gap: 8 }}>
          <Link href={`/${slug}/questions`} className="icon-btn" aria-label="Edit questions">
            <ListEdit />
          </Link>
          <button type="button" className="btn btn-ink btn-small" onClick={() => setSheet(true)}>
            <ShareUp />Share link
          </button>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <h1 className="h1">
          {total === 0 ? "No answers yet" : `${total} ${total === 1 ? "friend" : "friends"} answered`}
        </h1>
        <p className="body muted">Only you see this.</p>
      </div>

      {total === 0 ? (
        <button type="button" className="btn btn-accent" onClick={() => setSheet(true)}>
          <ShareUp />Share your link
        </button>
      ) : q ? (
        <>
          <div className="row between">
            <button type="button" className="icon-btn" aria-label="Previous question" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              <Back />
            </button>
            <div className="label">Question {index + 1}</div>
            <button
              type="button"
              className="icon-btn"
              aria-label="Next question"
              disabled={index === questions.length - 1}
              onClick={() => setIndex(index + 1)}
            >
              <Forward />
            </button>
          </div>
          <h2 className="h2">{q.text}</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {q.answers.length === 0 ? (
              <p className="body muted">Nobody answered this one yet.</p>
            ) : q.kind === "choice" ? (
              <>
              {q.options.map((opt) => {
                const n = q.answers.filter((a) => a === opt).length;
                const picks = q.answers.length - earlier.length;
                const pct = picks ? Math.round((n / picks) * 100) : 0;
                return (
                  <div key={opt} className="tally">
                    <div className="row between">
                      <span className="body">{opt}</span>
                      <span className="body" style={{ fontWeight: 700 }}>{n}</span>
                    </div>
                    <div className="tally-bar" role="img" aria-label={`${n} of ${picks} picked ${opt}`}>
                      <div style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              {earlier.length > 0 && (
                <>
                  <div className="label" style={{ marginTop: 8 }}>Earlier answers</div>
                  {earlier.map((a, i) => (
                    <div key={i} className="row" style={{ alignItems: "flex-start" }}>
                      <div className="avatar avatar-anon avatar-sm" aria-hidden="true"><Faceless size={20} /></div>
                      <p className="answer">{a}</p>
                    </div>
                  ))}
                </>
              )}
              </>
            ) : (
              q.answers.map((a, i) => (
                <div key={i} className="row" style={{ alignItems: "flex-start" }}>
                  <div className="avatar avatar-anon avatar-sm" aria-hidden="true"><Faceless size={20} /></div>
                  <p className="answer">{a}</p>
                </div>
              ))
            )}
          </div>
        </>
      ) : null}

      {sheet && <ShareSheet slug={slug} url={url} message={message} onClose={() => setSheet(false)} />}
    </main>
  );
}

function ShareSheet({ slug, url, message, onClose }: { slug: string; url: string; message: string; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="share-title">
        <div className="row between">
          <h2 id="share-title" className="h2">Share</h2>
          <button ref={closeRef} type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <Close />
          </button>
        </div>
        <ShareBlock slug={slug} url={url} initialMessage={message} />
      </div>
    </div>
  );
}
