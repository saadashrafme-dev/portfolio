export default function robots() {
  const url = process.env.SITE_URL;
  return {
    rules: { userAgent: "*", disallow: url ? "/api/" : "/" },
    sitemap: url ? url + "/sitemap.xml" : undefined,
  };
}
