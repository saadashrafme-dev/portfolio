"use client";
import { T } from "../language";
import { useState } from "react";
export default function Copy({ code }: { code?: string }) {
  const [notice, set] = useState("");
  return (
    <button
      className="share"
      aria-live="polite"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code ?? location.href);
          set("Copied!");
        } catch {
          set("Clipboard unavailable");
        }
        setTimeout(() => set(""), 2000);
      }}
    >
      <T>{notice || (code ? "Copy code" : "Copy article link")}</T>
    </button>
  );
}
