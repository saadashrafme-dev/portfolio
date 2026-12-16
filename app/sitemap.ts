import { articles } from "./posts";
import { projects } from "./data";
export default function sitemap() {
  const url = process.env.SITE_URL;
  return url
    ? [
        "/",
        "/projects",
        "/blog",
        "/contact",
        ...articles.filter((i) => !i.example).map((i) => "/blog/" + i.slug),
        ...projects.filter((i) => !i.example).map((i) => "/projects/" + i.slug),
      ].map((p) => ({ url: url + p }))
    : [];
}
