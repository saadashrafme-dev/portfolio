"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import german from "./de.json";

const Language = createContext({ de: false, change: (_de: boolean) => {} });
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [de, set] = useState(false);
  function change(next: boolean) {
    document.documentElement.lang = next ? "de" : "en";
    set(next);
  }
  return (
    <Language.Provider value={{ de, change }}>{children}</Language.Provider>
  );
}
export function LanguageSwitch() {
  const { de, change } = useContext(Language);
  return (
    <div
      className="languages"
      role="group"
      aria-label={de ? "Sprache" : "Language"}
    >
      {["EN", "DE"].map((code) => (
        <button
          type="button"
          key={code}
          lang={code.toLowerCase()}
          title={code === "DE" ? "Deutsch" : "English"}
          aria-pressed={de === (code === "DE")}
          onClick={() => change(code === "DE")}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
export function useTranslate() {
  const { de } = useContext(Language);
  return (text: string) =>
    de && Object.hasOwn(german, text.trim())
      ? text.replace(text.trim(), german[text.trim() as keyof typeof german])
      : text;
}
export function T({ children }: { children: string }) {
  const translate = useTranslate();
  return translate(children);
}
export function Localized({ en, de }: { en: ReactNode; de: ReactNode }) {
  return useContext(Language).de ? de : en;
}
