"use client";
import { T } from "../language";
import { useState } from "react";
export default function Form() {
  const [state, set] = useState("");
  const busy = state === "Sending…";
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        set("Sending…");
        try {
          const r = await fetch("/api/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(new FormData(form))),
          });
          const data = await r.json();
          set(data.message);
          if (r.ok) form.reset();
        } catch {
          set("Could not confirm submission. Please try again later.");
        }
      }}
    >
      {["Name", "Email", "Subject"].map((n) => (
        <label key={n}>
          <T>{n}</T>
          <input
            name={n}
            type={n === "Email" ? "email" : "text"}
            autoComplete={n === "Subject" ? "off" : n.toLowerCase()}
            required
            pattern=".*\S.*"
            maxLength={150}
          />
        </label>
      ))}
      <input
        className="trap"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
      />
      <label>
        <T>Message</T>
        <textarea rows={6} name="Message" maxLength={4000} required />
      </label>
      <button className="btn" disabled={busy}>
        <T>{busy ? state : "Send message ↗"}</T>
      </button>
      <p role="status">
        <T>{state}</T>
      </p>
    </form>
  );
}
