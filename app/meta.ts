export function meta(
  title: string,
  path: string,
  description = "Explore Saad Ashraf’s work in AI, data science and software engineering.",
  example = false,
  image = "/hero.webp",
) {
  const url = process.env.SITE_URL;
  return {
    title,
    description,
    robots: example ? { index: false } : undefined,
    alternates: url ? { canonical: url + path } : undefined,
    openGraph: {
      title: title + " | Saad Ashraf",
      description,
      images: url ? [url + image] : [],
    },
  };
}
