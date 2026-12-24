"use client";
import { T, LanguageSwitch, useTranslate } from "./language";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

export default function Nav() {
  const tr = useTranslate();
  const path = usePathname();
  const [open, set] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [path]);
  useEffect(() => {
    const io = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("seen");
          io.unobserve(e.target);
        }
      }),
    );
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse")
        document.documentElement.style.setProperty(
          "--shift",
          (e.clientX / window.innerWidth - 0.5) * 10 + "px",
        );
    };
    window.addEventListener("pointermove", move);
    return () => {
      io.disconnect();
      window.removeEventListener("pointermove", move);
    };
  }, [path]);
  return (
    <header
      className={open ? "open" : (path === "/" || path === "/blog") && !scrolled ? "overHero" : ""}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          set(false);
          document.getElementById("toggle")?.focus();
        }
      }}
    >
      <Link className="brand" href="/" onClick={() => set(false)}>
        <Image src="/saad.jpg" width={48} height={48} alt="" loading="eager" />
        Saad Ashraf
      </Link>
      <LanguageSwitch />
      <button
        id="toggle"
        aria-expanded={open}
        aria-label={tr("Toggle navigation")}
        onClick={() => set(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav>
        {["Home", "Projects", "Blogs", "Contact"].map((l, i) => {
          const href = ["/", "/projects", "/blog", "/contact"][i];
          return (
            <Link
              key={l}
              href={href}
              aria-current={
                path === href || path.startsWith(href + "/")
                  ? "page"
                  : undefined
              }
              onClick={() => set(false)}
            >
              <T>{l}</T>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
