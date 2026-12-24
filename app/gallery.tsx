"use client";
import { T, useTranslate } from "./language";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Search } from "lucide-react";
import type { Item } from "./data";
export function Links({ item }: { item: Item }) {
  return (
    <>
      {item.source && <a href={item.source}>Source code ↗</a>}{" "}
      {item.demo && <a href={item.demo}>Live demo ↗</a>}
    </>
  );
}
export function Gallery({
  items,
  blog = false,
}: {
  items: Item[];
  blog?: boolean;
}) {
  return (
    <div className="grid">
      {items.map((i) => (
        <article key={i.slug}>
          <Link href={(blog ? "/blog/" : "/projects/") + i.slug}>
            <div className="cover">
              <Image width={840} height={400} src={i.image} alt="" />
            </div>
            <small>
              <T>{i.example ? "Example · " : ""}</T>
              <T>{i.featured ? "Featured · " : ""}</T>
              <T>{i.category}</T>
            </small>
            <h3>
              <T>{i.title}</T>
            </h3>
            <p>
              <T>{i.summary}</T>
            </p>
            {blog ? (
              <p>
                <T>{i.date || "Unpublished"}</T> · {i.minutes} <T>min read</T>
              </p>
            ) : (
              <div>
                {i.tags?.map((t) => (
                  <span className="tag" key={t}>
                    <T>{t}</T>
                  </span>
                ))}
              </div>
            )}
            <strong>
              <T>{blog ? "Read Article" : "View Case Study"}</T>{" "}
              <ArrowUpRight size={17} />
            </strong>
          </Link>
          <Links item={i} />
        </article>
      ))}
    </div>
  );
}
export default function Catalog({
  items,
  blog = false,
}: {
  items: Item[];
  blog?: boolean;
}) {
  const tr = useTranslate();
  const [q, Q] = useState(""),
    [c, C] = useState("All"),
    [limit, L] = useState(6);
  const results = items
    .filter(
      (i) =>
        (c === "All" || i.category === c) &&
        [
          i.title,
          i.summary,
          i.category,
          i.overview,
          i.overview && tr(i.overview),
          ...Object.keys(i.sections || {}),
          i.tags,
          tr(i.title),
          tr(i.summary),
          tr(i.category),
          i.tags?.map(tr),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  return (
    <section className={blog ? "page blog-catalog" : "page"} id={blog ? "articles" : undefined}>
      <small>
        <T>{blog ? "Writing" : "Selected work"}</T>
      </small>
      {blog ? <h2><T>Blogs</T></h2> : <h1><T>Projects</T></h1>}
      <label className="search">
        <Search size={20} />
        <input
          aria-label={tr("Search")}
          type="search"
          placeholder={tr(blog ? "Search articles" : "Search projects")}
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
      </label>
      <div className="filters">
        {["All", ...new Set(items.map((i) => i.category))].map((k) => (
          <button key={k} aria-pressed={k === c} onClick={() => C(k)}>
            <T>{k}</T>
          </button>
        ))}
      </div>
      <Gallery items={results.slice(0, limit)} blog={blog} />
      {!results.length && (
        <p role="status">
          <T>No matches found. Try a different search or category.</T>
        </p>
      )}
      {results.length > limit && (
        <button className="btn" onClick={() => L(limit + 6)}>
          <T>Load more</T>
        </button>
      )}
    </section>
  );
}
