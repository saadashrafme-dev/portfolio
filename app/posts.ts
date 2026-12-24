import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Item } from "./data";
const dir = path.join(process.cwd(), "content");
export const posts = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".md") && !f.endsWith(".de.md"))
  .flatMap((file) => {
    const { data, content } = matter(
      fs.readFileSync(path.join(dir, file), "utf8"),
    );
    if (data.status === "draft") return [];
    const item: Item = {
      ...(data as Item),
      slug: file.slice(0, -3),
      example: data.status !== "published",
      minutes: Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 210)),
    };
    const deFile = path.join(dir, item.slug + ".de.md");
    const contentDe = fs.existsSync(deFile)
      ? fs.readFileSync(deFile, "utf8")
      : undefined;
    return [{ item, content, contentDe }];
  })
  .sort((a, b) => (b.item.date || "").localeCompare(a.item.date || ""));
export const articles = posts.map((p) => p.item);
export function selection(items: Item[], featured = false) {
  const live = items.filter((i) => !i.example);
  const list = live.length ? live : items;
  return featured && list.some((i) => i.featured)
    ? list.filter((i) => i.featured)
    : list;
}
