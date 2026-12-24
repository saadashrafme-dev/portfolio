import { availableCVs } from "./downloads";
import { T, LanguageProvider } from "./language";
import Image from "next/image";
import { Mail, MapPin, ArrowUp, ArrowUpRight } from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import Nav from "./nav";
import Link from "next/link";
import { profile, projects } from "./data";
const domain = process.env.SITE_URL;
export const metadata = {
  title: { default: "Saad Ashraf | AI Engineer", template: "%s | Saad Ashraf" },
  description:
    "AI engineering, machine learning and data science projects and notes by Saad Ashraf.",
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png", sizes: "96x96" }],
    shortcut: "/favicon.ico",
  },
  ...(domain ? { metadataBase: new URL(domain) } : {}),
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          <a className="skip" href="#main">
            <T>Skip to content</T>
          </a>
          <Nav />
          <main id="main">{children}</main>
          <footer>
            <div className="footColumns">
              <div className="footProfile">
                <Link href="/">
                  <Image src="/saad.jpg" width={44} height={44} alt="" />
                  Saad Ashraf
                </Link>
                <p>
                  <T>
                    AI engineer building voice agents, machine learning models
                    and automation tools for healthcare teams.
                  </T>
                </p>
              </div>
              <div>
                <h2>
                  <T>Quick links</T>
                </h2>
                <Link href="/">
                  <T>Home</T>
                </Link>
                <Link href="/#about">
                  <T>About Saad</T>
                </Link>
                <Link href="/projects">
                  <T>Projects</T>
                </Link>
                <Link href="/blog">
                  <T>Blogs</T>
                </Link>
                <Link href="/contact">
                  <T>Contact</T>
                </Link>
              </div>
              <div>
                <h2>
                  <T>Selected projects</T>
                </h2>
                {projects
                  .filter((i) => i.featured && !i.example)
                  .slice(0, 4)
                  .map((i) => (
                    <Link key={i.slug} href={"/projects/" + i.slug}>
                      <T>{i.title}</T>
                    </Link>
                  ))}
              </div>
              <div className="footContact">
                <h2>
                  <T>Get in touch</T>
                </h2>
                <Link href="/contact">
                  <Mail />
                  <T>Send a message</T>
                </Link>
                {profile.socials.map((s) => (
                  <a key={s.url} href={s.url}>
                    <ArrowUpRight />
                    {s.name}
                  </a>
                ))}
                <span>
                  <MapPin />
                  <T>Germany</T>
                </span>
                {availableCVs.map(({ url, label, lang }) => (
                  <a key={lang} href={url} download hrefLang={lang}>
                    <T>Download CV</T> · <span lang={lang}>{label}</span>
                  </a>
                ))}
              </div>
            </div>
            <div className="footBase">
              <span>© {new Date().getFullYear()} Saad Ashraf</span>
              <a href="#main">
                <T>Back to top</T> <ArrowUp size={15} />
              </a>
            </div>
          </footer>
        </LanguageProvider>
      </body>
    </html>
  );
}
