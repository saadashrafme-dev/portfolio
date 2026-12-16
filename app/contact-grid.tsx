"use client";
import { useRef, useEffect, type ReactNode } from "react";
export default function ContactGrid({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = ref.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function clear() {
      cancelAnimationFrame(frame);
      root.removeAttribute("data-lit");
    }
    function move(e: PointerEvent) {
      if (motion.matches || e.pointerType === "touch") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = root.getBoundingClientRect();
        const x = e.clientX - box.left,
          y = e.clientY - box.top;
        const layer = root.firstElementChild as HTMLElement;
        layer.style.setProperty("--x", x + "px");
        layer.style.setProperty("--y", y + "px");
        layer.style.setProperty("--cell-x", Math.floor(x / 34) * 34 + "px");
        layer.style.setProperty("--cell-y", Math.floor(y / 34) * 34 + "px");
        root.setAttribute("data-lit", "");
      });
    }
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", clear);
    motion.addEventListener("change", clear);
    return () => {
      clear();
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", clear);
      motion.removeEventListener("change", clear);
    };
  }, []);
  return (
    <section className="closing" ref={ref}>
      <div className="gridLight" aria-hidden="true" />
      {children}
    </section>
  );
}
