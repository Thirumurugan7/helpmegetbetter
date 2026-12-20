"use client";

import { useActionState } from "react";
import { createPage, type CreateState } from "@/app/actions";
import { LIMITS } from "@/lib/content";

export default function CreateForm() {
  const [state, action, pending] = useActionState<CreateState, FormData>(createPage, {});

  return (
    <form action={action} style={{ display: "flex", flexDirection: "column", gap: 24, flexGrow: 1 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <label htmlFor="name" className="label">Your name</label>
        <input
          id="name"
          name="name"
          className="field field-big"
          autoComplete="given-name"
          maxLength={LIMITS.name}
          required
          enterKeyHint="go"
        />
        {state.error && <p className="error" role="alert">{state.error}</p>}
      </div>
      <div className="spacer" />
      <button className="btn btn-accent" type="submit" disabled={pending}>
        {pending ? "Making your link" : "Get my link"}
      </button>
    </form>
  );
}
