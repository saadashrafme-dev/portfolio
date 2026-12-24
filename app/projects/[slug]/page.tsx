import { Localized, T } from "../../language";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { profile, projects } from "../../data";
import { Links } from "../../gallery";
import { meta } from "../../meta";
import ProjectCaseStudy, { isCaseStudy } from "../../podda-case-study";
type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () =>
  projects.map(({ slug }) => ({ slug }));
async function find({ params }: Props) {
  const { slug } = await params;
  return projects.find((i) => i.slug === slug) ?? notFound();
}
export async function generateMetadata(p: Props) {
  const i = await find(p);
  return meta(i.title, "/projects/" + i.slug, i.summary, i.example, i.image);
}
export default async function Project(p: Props) {
  const i = await find(p);
  return (
    <section className="page detail">
      <Link href="/projects">
        <T>← All projects</T>
      </Link>
      <small>
        <T>{i.example ? "Development example · " : ""}</T>
        <T>{i.category}</T>
      </small>
      <h1>
        <T>{i.title}</T>
      </h1>
      {i.tags?.map((t) => (
        <span className="tag" key={t}>
          <T>{t}</T>
        </span>
      ))}
      <Links item={i} />
      {(i.overview || i.summary) && <p className="project-overview"><T>{i.overview || i.summary}</T></p>}
      {i.metrics && (
        <dl className="project-metrics">
          {i.metrics.map(([value, label]) => (
            <div key={label}>
              <dt><T>{label}</T></dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <Image className="wide" width={840} height={400} src={i.image} alt="" />
      {i.features && (
        <div>
          <h2><T>What patients can do 24/7</T></h2>
          <ul style={{ paddingInlineStart: "1.25rem", lineHeight: 1.8, listStyle: "disc" }}>
            {i.features.map((feature) => (
              <li key={feature}><T>{feature}</T></li>
            ))}
          </ul>
        </div>
      )}
      {isCaseStudy(i.slug) ? <ProjectCaseStudy slug={i.slug} /> : Object.entries(i.sections || {}).map(([k, v]) => (
        <div key={k}>
          <h2>
            <T>{k}</T>
          </h2>
          <p>
            <T>{v}</T>
          </p>
          {i.examples?.after === k && (
            <div className="project-examples">
              {i.examples.images.map(([src, caption]) => (
                <figure key={src}>
                  <Image src={src} width={498} height={520} alt="" />
                  <figcaption><T>{caption}</T></figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
      ))}
      {i.shots && !isCaseStudy(i.slug) && (
        <div>
          <h2><T>Dashboard concepts</T></h2>
          <p><T>These mockups use fictional records and sample metrics. Select an image to enlarge it.</T></p>
          {i.shots.map((src, index) => (
            <a key={src} href={src} style={{ display: "block", cursor: "zoom-in" }}>
              <Image
                className="wide"
                width={1800}
                height={1125}
                src={src}
                alt={i.title + (index === 0 ? " dashboard overview" : " record details")}
              />
            </a>
          ))}
        </div>
      )}
      {i.video && <video controls className="wide" src={i.video} />}
      <div className="project-contact">
        <Localized
          en={<a href={profile.cvs[0].url}>View my CV</a>}
          de={<a href={profile.cvs[1].url}>Lebenslauf ansehen</a>}
        />
        <Link href="/contact"><T>Contact me</T></Link>
      </div>
    </section>
  );
}
