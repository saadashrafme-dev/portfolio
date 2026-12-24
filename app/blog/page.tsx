import Image from "next/image";
import { ArrowDown } from "lucide-react";
import Catalog from "../gallery";
import { articles } from "../posts";
import { T } from "../language";
import { meta } from "../meta";

export const metadata = meta(
  "Blogs",
  "/blog",
  "Practical notes on machine learning, data science and engineering, grounded in mathematics, research and real projects.",
  false,
  "/blog-hero.webp",
);

export default function Page() {
  return (
    <>
      <section className="blog-hero" aria-labelledby="blog-hero-title">
        <Image
          src="/blog-hero.webp"
          alt=""
          className="blog-hero__image"
          fill
          sizes="100vw"
          preload
          unoptimized
        />
        <div className="blog-hero__content">
          <small><i /><T>Blog / Research & insights</T></small>
          <h1 id="blog-hero-title"><T>AI, under the hood.</T></h1>
          <p><T>Practical notes on machine learning, data science and engineering, grounded in mathematics, research and real projects.</T></p>
          <a className="btn blog-hero__cta" href="#articles">
            <T>Explore articles</T> <ArrowDown size={18} />
          </a>
        </div>
      </section>
      <Catalog items={articles} blog />
    </>
  );
}
