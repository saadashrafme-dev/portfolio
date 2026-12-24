import fs from "node:fs";
import path from "node:path";
import Image from "next/image";
import Markdown from "react-markdown";
import math from "remark-math";
import gfm from "remark-gfm";
import katex from "rehype-katex";
import "katex/dist/katex.min.css";
import { Localized } from "./language";

const imageSizes: Record<string, [number, number]> = {
  "/podda-cnn-architecture.svg": [1000, 590],
  "/podda-convolution-example.svg": [1000, 555],
  "/podda-model-size.svg": [1000, 480],
  "/podda-training-history.webp": [1380, 686],
  "/podda-confusion-matrix.webp": [1253, 1007],
  "/podda-tomato.png": [495, 520],
  "/podda-apple.png": [498, 505],
};

function CaseArticle({ body, lang }: { body: string; lang: "en" | "de" }) {
  const headings = Array.from(body.matchAll(/^## (.+)$/gm), (m) => m[1]);

  return (
    <div className="case-study" lang={lang}>
      <aside className="case-study-toc" aria-label={lang === "de" ? "Inhalt" : "Contents"}>
        <h3>{lang === "de" ? "Auf dieser Seite" : "On this page"}</h3>
        <ol>
          {headings.map((heading, index) => (
            <li key={heading}>
              <a href={"#case-section-" + index}>{heading}</a>
            </li>
          ))}
        </ol>
      </aside>
      <div className="prose case-study-prose">
        <Markdown
          remarkPlugins={[gfm, math]}
          rehypePlugins={[katex]}
          components={{
            h2: ({ children }) => (
              <h2 id={"case-section-" + headings.indexOf(String(children))}>
                {children}
              </h2>
            ),
            img: ({ src, alt }) => {
              if (typeof src !== "string" || !imageSizes[src]) return null;
              const [width, height] = imageSizes[src];
              const phone = src === "/podda-tomato.png" || src === "/podda-apple.png";
              return (
                <a href={src} className={phone ? "case-figure case-phone" : "case-figure"}>
                  <Image
                    src={src}
                    alt={alt ?? ""}
                    width={width}
                    height={height}
                    unoptimized
                  />
                </a>
              );
            },
          }}
        >
          {body}
        </Markdown>
      </div>
    </div>
  );
}

export default function PoddaCaseStudy() {
  const dir = path.join(process.cwd(), "content", "projects");
  const en = fs.readFileSync(path.join(dir, "podda.en.md"), "utf8");
  const de = fs.readFileSync(path.join(dir, "podda.de.md"), "utf8");
  return (
    <Localized
      en={<CaseArticle body={en} lang="en" />}
      de={<CaseArticle body={de} lang="de" />}
    />
  );
}
