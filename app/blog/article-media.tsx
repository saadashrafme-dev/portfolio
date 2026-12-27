"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Localized } from "../language";

export default function ArticleMedia({ image, video }: { image: string; video: string }) {
  const [active, setActive] = useState(0);
  const player = useRef<HTMLVideoElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  function slide(next: number) {
    if (next === 0) player.current?.pause();
    setActive(next);
  }

  return (
    <section className="article-media" aria-label="Article media">
      <div
        className={"article-media-viewport" + (active === 1 ? " is-video" : "")}
        onTouchStart={(event) => {
          const point = event.touches[0];
          touch.current = { x: point.clientX, y: point.clientY };
        }}
        onTouchEnd={(event) => {
          const start = touch.current;
          touch.current = null;
          if (!start) return;
          const point = event.changedTouches[0];
          const dx = point.clientX - start.x;
          const dy = point.clientY - start.y;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) slide(dx < 0 ? 1 : 0);
        }}
        onTouchCancel={() => { touch.current = null; }}
      >
        <div className="article-media-track" style={{ transform: "translateX(" + (-active * 100) + "%)" }}>
          <div className="article-media-slide" aria-hidden={active !== 0}>
            <Image src={image} alt="Transformer architecture illustration" width={840} height={400} />
          </div>
          <div className="article-media-slide" aria-hidden={active !== 1} inert={active !== 1}>
            <video ref={player} src={video} controls playsInline preload="none" aria-label="How Transformers work: 40-second animation with sound" />
          </div>
        </div>
      </div>
      <div className="article-media-controls" role="group" aria-label="Choose slide">
        <button type="button" onClick={() => slide(0)} aria-pressed={active === 0}>
          <span aria-hidden="true">←</span> <Localized en="Illustration" de="Illustration" />
        </button>
        <span className="article-media-count" aria-live="polite">{active + 1} / 2</span>
        <button type="button" onClick={() => slide(1)} aria-pressed={active === 1}>
          <Localized en="Watch video" de="Video ansehen" /> <span aria-hidden="true">→</span>
        </button>
      </div>
      <p className="article-media-hint"><Localized en="Swipe or select a slide to see the animation with sound." de="Wischen oder Folie auswählen, um die Animation mit Ton anzusehen." /></p>
    </section>
  );
}
