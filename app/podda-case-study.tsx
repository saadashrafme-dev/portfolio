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
  "/claims-overview.webp": [1800, 1125],
  "/claims-detail.webp": [1800, 1125],
  "/cirrus-overview.webp": [1800, 1125],
  "/cirrus-detail.webp": [1800, 1125],
};

const caseStudies = ["podda", "voice-agents", "claims", "cirrus"] as const;
export type CaseStudySlug = (typeof caseStudies)[number];
export function isCaseStudy(slug: string): slug is CaseStudySlug {
  return caseStudies.some((value) => value === slug);
}

function figureSize(src: string): [number, number] | undefined {
  if (imageSizes[src]) return imageSizes[src];
  // Technical charts and dashboard mockups are authored as 1000 x 600 SVGs.
  if (/^\/case-(?:voice|claims|cirrus)-[a-z0-9-]+\.svg$/.test(src) &&
      fs.existsSync(path.join(process.cwd(), "public", src.slice(1)))) return [1000, 600];
  return undefined;
}

function CaseArticle({ body, lang, slug }: { body: string; lang: "en" | "de"; slug: CaseStudySlug }) {
  const headings = Array.from(body.matchAll(/^## (.+)$/gm), (m) => m[1]);

  return (
    <div className={"case-study case-study--" + slug} lang={lang}>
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
              if (typeof src !== "string") return null;
              const dimensions = figureSize(src);
              if (!dimensions) throw new Error("Missing case study figure: " + src);
              const [width, height] = dimensions;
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

export default function ProjectCaseStudy({ slug }: { slug: CaseStudySlug }) {
  const dir = path.join(process.cwd(), "content", "projects");
  const en = fs.readFileSync(path.join(dir, slug + ".en.md"), "utf8");
  const de = fs.readFileSync(path.join(dir, slug + ".de.md"), "utf8");
  return (
    <Localized
      en={<CaseArticle body={en} lang="en" slug={slug} />}
      de={<CaseArticle body={de} lang="de" slug={slug} />}
    />
  );
}
