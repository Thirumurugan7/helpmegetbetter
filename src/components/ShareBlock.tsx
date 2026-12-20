"use client";

import { useRef, useState } from "react";
import { updateMessage } from "@/app/actions";
import { DEFAULT_MESSAGE, LIMITS } from "@/lib/content";
import { Camera, Chat, Pencil, XMark } from "./icons";

type Props = { slug: string; url: string; initialMessage: string };

export default function ShareBlock({ slug, url, initialMessage }: Props) {
  const [message, setMessage] = useState(initialMessage);
  const [copied, setCopied] = useState(false);
  const [igNote, setIgNote] = useState(false);
  const saved = useRef(initialMessage);
  const area = useRef<HTMLTextAreaElement>(null);

  const shareText = `${message.trim() || DEFAULT_MESSAGE} ${url}`;
  const displayUrl = url.replace(/^https?:\/\//, "");

  async function save() {
    if (message.trim() === saved.current) return;
    try {
      const clean = await updateMessage(slug, message);
      saved.current = clean;
      setMessage(clean);
    } catch {
      /* keep the local text; sharing still uses it */
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
  }

  async function copyLink() {
    await copy(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function shareInstagram() {
    save();
    await copy(url);
    try {
      const res = await fetch(`/${slug}/story`);
      const blob = await res.blob();
      const file = new File([blob], "help-me-get-better.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      setIgNote(true);
    } catch {
      setIgNote(true);
    }
  }

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="row between">
          <label htmlFor="message" className="label">Your message</label>
          <button
            type="button"
            onClick={() => area.current?.focus()}
            className="label"
            style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--accent)", background: "none", border: 0, padding: "8px 0", cursor: "pointer" }}
          >
            <Pencil color="var(--accent)" />Edit
          </button>
        </div>
        <textarea
          id="message"
          ref={area}
          className="field"
          rows={3}
          maxLength={LIMITS.message}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onBlur={save}
        />
      </div>

      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="body" style={{ fontWeight: 700, overflowWrap: "anywhere" }}>{displayUrl}</div>
        <button type="button" className="btn btn-ink btn-small" onClick={copyLink} aria-live="polite">
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>

      <div className="grid-3">
        <a
          className="share-tile"
          href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={save}
        >
          <Chat color="var(--accent)" />WhatsApp
        </a>
        <button type="button" className="share-tile" onClick={shareInstagram}>
          <Camera color="var(--accent)" />Instagram
        </button>
        <a
          className="share-tile"
          href={`https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={save}
        >
          <XMark color="var(--accent)" />X
        </a>
      </div>
      {igNote && (
        <p className="body muted" role="status">
          Story image saved and link copied. Post the image and add the link as a sticker.
        </p>
      )}
    </>
  );
}
