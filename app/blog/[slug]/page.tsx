import { T, Localized } from "../../language";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import Markdown from "react-markdown";
import math from "remark-math";
import gfm from "remark-gfm";
import katex from "rehype-katex";
import hljs from "highlight.js";
import "highlight.js/styles/github-dark.css";
import "katex/dist/katex.min.css";
import Copy from "../copy";
import ArticleMedia from "../article-media";
import { articles, posts } from "../../posts";
import { Gallery } from "../../gallery";
import { meta } from "../../meta";
type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () =>
  articles.map(({ slug }) => ({ slug }));
async function find({ params }: Props) {
  const { slug } = await params;
  return posts.find((p) => p.item.slug === slug) ?? notFound();
}
export async function generateMetadata(p: Props) {
  const { item: i } = await find(p);
  return meta(i.title, "/blog/" + i.slug, i.summary, i.example, i.image);
}
export default async function Post(p: Props) {
  const { item: i, content, contentDe } = await find(p);
  const headings = Array.from(
    content.replace(/```[^]*?```/g, "").matchAll(/^## (.+)$/gm),
    (m) => m[1],
  );
  function renderArticle(content: string) {
    const headings = Array.from(content.matchAll(/^## (.+)$/gm), (m) => m[1]);
    return (
      <Markdown
        remarkPlugins={[gfm, math]}
        rehypePlugins={[katex]}
        components={{
          h2: ({ children }) => (
            <h2 id={"section-" + headings.indexOf(String(children))}>
              {children}
            </h2>
          ),
          code: ({ className, children }) => {
            const language = className?.split("language-")[1],
              code = String(children);
            return language ? (
              <>
                <Copy code={code} />
                <code
                  dangerouslySetInnerHTML={{
                    __html: hljs.highlight(code, {
                      language: hljs.getLanguage(language)
                        ? language
                        : "plaintext",
                    }).value,
                  }}
                />
              </>
            ) : (
              <code>{children}</code>
            );
          },
        }}
      >
        {content}
      </Markdown>
    );
  }
  const related = articles
    .filter((a) => a.slug !== i.slug && !!a.example === !!i.example)
    .sort(
      (a, b) =>
        Number(b.category === i.category) - Number(a.category === i.category),
    )
    .slice(0, 2);
  return (
    <section className="page detail">
      <div className="progress" />
      <Link href="/blog">
        <T>← All blogs</T>
      </Link>
      <small>
        <T>{i.example ? "Unpublished example · " : ""}</T>
        <T>{i.category}</T>
      </small>
      <h1>
        <T>{i.title}</T>
      </h1>
      <p>
        <T>
          {i.example ? "Sample editorial content" : "Saad Ashraf · " + i.date}
        </T>{" "}
        · {i.minutes} <T>min read</T>
      </p>
      {i.video ? <ArticleMedia image={i.image} video={i.video} /> : <Image className="wide" src={i.image} alt="" width={840} height={400} />}
      {headings.length > 0 && (
        <aside>
          <h3>
            <T>On this page</T>
          </h3>
          <ol>
            {headings.map((h, j) => (
              <li key={j}>
                <a href={"#section-" + j}>
                  <T>{h}</T>
                </a>
              </li>
            ))}
          </ol>
        </aside>
      )}
      <div className="prose">
        <Localized
          en={renderArticle(content)}
          de={renderArticle(contentDe ?? translateArticle(content))}
        />
      </div>
      <Copy />
      {process.env.SITE_URL && (
        <a
          href={
            "https://www.linkedin.com/sharing/share-offsite/?url=" +
            encodeURIComponent(process.env.SITE_URL + "/blog/" + i.slug)
          }
        >
          <T>Share on LinkedIn</T>
        </a>
      )}
      {!!related.length && (
        <>
          <h2>
            <T>Related articles</T>
          </h2>
          <Gallery items={related} blog />
        </>
      )}
    </section>
  );
}

import german from "../../de.json";
function translateArticle(text: string) {
  return text
    .split("\n")
    .map((line) =>
      line.replace(/[^|\[\]]+/g, (part) => {
        const key = part.replace(/^## /, "").trim();
        return Object.hasOwn(german, key)
          ? part.replace(key, () => german[key as keyof typeof german])
          : part;
      }),
    )
    .join("\n");
}
