"use client";
import { useRef } from "react";
import { Download, X } from "lucide-react";
import type { profile } from "./data";
import { T, useTranslate } from "./language";

export default function CVDownload({ cvs }: { cvs: typeof profile.cvs }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const tr = useTranslate();
  return (
    <>
      <button
        className="btn outline"
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Download size={17} />
        <T>Download CV</T>
      </button>
      <dialog
        ref={dialog}
        className="cvDialog"
        aria-labelledby="cvTitle"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <button
            type="button"
            className="cvClose"
            aria-label={tr("Close")}
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
          <h3 id="cvTitle">
            <T>Download CV</T>
          </h3>
          {cvs.map(({ url, lang, label }) => (
            <a
              key={lang}
              href={url}
              download
              lang={lang}
              hrefLang={lang}
              onClick={() => dialog.current?.close()}
            >
              {label} · PDF <Download size={17} />
            </a>
          ))}
        </div>
      </dialog>
    </>
  );
}
