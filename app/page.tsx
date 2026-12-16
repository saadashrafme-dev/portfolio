import { availableCVs, hasDownload } from "./downloads";
import CVDownload from "./cv-download";
import { T } from "./language";
import ContactGrid from "./contact-grid";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowDown,
  Mail,
  GraduationCap,
  BriefcaseBusiness,
} from "lucide-react";
import { experience, education, skills, projects, Entry } from "./data";
import { articles, selection } from "./posts";
import { Gallery } from "./gallery";
import { meta } from "./meta";
export const metadata = meta("AI Engineer & Data Scientist", "/");
function Introduction() {
  return (
    <div className="intro">
      <small>
        <i />
        <T>OPEN TO WORK · GERMANY, remote</T>
      </small>
      <p className="heroNote">
        <T>
          Available 20 h/week as a working student, and ready to go full-time ·
          1+ year in industry · Open to relocating
        </T>
      </p>
      <h1>Saad Ashraf</h1>
      <h2>
        <b>
          <T>AI Engineer</T>
        </b>{" "}
        &amp; Data Scientist
      </h2>
      <p className="tagline">
        <T>
          I build voice agents, machine learning models and automation tools
          that save teams time.
        </T>
      </p>
      <p className="heroNote">
        <T>
          1+ year in industry · M.Sc. student at TU Ilmenau · Open to relocating
        </T>
      </p>
      <div className="actions">
        <Link className="btn" href="/projects">
          <T>View Projects</T> <ArrowUpRight size={19} />
        </Link>
        {availableCVs.length > 0 && <CVDownload cvs={availableCVs} />}
      </div>
    </div>
  );
}
function Timeline({
  items,
  academic = false,
}: {
  items: Entry[];
  academic?: boolean;
}) {
  return (
    <div className="line">
      {items.map((x) => (
        <div key={x.title} className="event reveal">
          {x.logo ? (
            <Image src={x.logo} width={34} height={34} alt="" />
          ) : academic ? (
            <GraduationCap />
          ) : (
            <BriefcaseBusiness />
          )}
          <small>
            {x.website ? (
              <a href={x.website} target="_blank" rel="noopener noreferrer"
                style={{ textDecoration: "underline", textUnderlineOffset: "3px" }}>
                <T>{x.place}</T> ?
              </a>
            ) : (
              <T>{x.place}</T>
            )}
          </small>
          <h3>
            <T>{x.title}</T>
          </h3>
          <p>
            <T>{x.date}</T>
          </p>
          {x.contributions && (
            <ul>
              {x.contributions.map((text) => (
                <li key={text}>
                  <T>{text}</T>
                </li>
              ))}
            </ul>
          )}
          {[x.responsibilities, x.technologies, x.achievements].map(
            (a, i) =>
              a && (
                <p key={i}>
                  {a.map((text, index) => (
                    <span key={index}>
                      {index > 0 && " · "}
                      <T>{text}</T>
                    </span>
                  ))}
                </p>
              ),
          )}
          {x.document && hasDownload(x.document.url) && (
            <a
              className="documentLink"
              href={x.document.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <T>{x.document.label}</T> · PDF ↗
            </a>
          )}
        </div>
      ))}
    </div>
  );
}
export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: "Saad Ashraf",
            jobTitle: "AI Engineer & Data Scientist",
          }),
        }}
      />
      <div className="hero">
        <div className="scene" />
        <Introduction />
        <a className="scroll" href="#about">
          <ArrowDown size={16} /> <T>Scroll to explore</T>
        </a>
      </div>
      <section id="about" className="split reveal">
        <div>
          <small>
            <T>01 / Profile</T>
          </small>
          <h2>
            <T>About Saad</T>
          </h2>
          <h3>
            <T>I’m Saad Ashraf, an AI engineer and data specialist based in Germany.</T>
          </h3>
          <p>
            <T>
              At CareCloud, I worked with clinic staff to understand where they
              lost time. I built tools to flag risky billing claims, review
              calls and help phone agents respond faster.
            </T>
          </p>
          <p>
            <T>
              Now I’m pursuing a master’s in Research in Computer &amp; Systems
              Engineering at TU Ilmenau. I’m particularly interested in how
              machine learning and speech technology can make everyday software
              easier to use.
            </T>
          </p>
          <Link className="btn outline" href="/contact">
            <T>Get in touch</T> <ArrowUpRight size={17} />
          </Link>
        </div>
        <iframe
          className="hologram"
          src="/hologram/index.html"
          title="Animated titanium hologram"
          loading="lazy"
          aria-hidden="true"
          tabIndex={-1}
        />
      </section>
      <section className="split">
        <div>
          <small>
            <T>02 / Industry</T>
          </small>
          <h2>
            <T>Experience</T>
          </h2>
        </div>
        <Timeline items={experience} />
      </section>
      <section className="split">
        <div>
          <small>
            <T>03 / Academic</T>
          </small>
          <h2>
            <T>Education</T>
          </h2>
        </div>
        <Timeline items={education} academic />
      </section>
      <section className="split reveal">
        <div>
          <small>
            <T>04 / Focus areas</T>
          </small>
          <h2>
            <T>Technical expertise</T>
          </h2>
        </div>
        <div>
          {skills.map(([s, details], i) => (
            <h3 className="skill" key={s}>
              <small>0{i + 1}</small>
              <span>
                <T>{s}</T>
                <em>
                  <T>{details}</T>
                </em>
              </span>
            </h3>
          ))}
        </div>
      </section>
      <section className="reveal">
        <small>
          <T>05 / Work</T>
        </small>
        <h2>
          <T>Featured projects</T>
        </h2>
        <Gallery items={selection(projects, true).slice(0, 3)} />
        <Link className="btn outline" href="/projects">
          <T>View All Projects ↗</T>
        </Link>
      </section>
      <section className="reveal">
        <small>
          <T>06 / Writing</T>
        </small>
        <h2>
          <T>Latest blogs</T>
        </h2>
        <Gallery items={selection(articles).slice(0, 3)} blog />
        <Link className="btn outline" href="/blog">
          <T>View All Blogs ↗</T>
        </Link>
      </section>
      <ContactGrid>
        <div className="invitation">
          <svg
            className="waves"
            viewBox="0 0 1000 300"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="ocean" x2="1" y2="1">
                <stop stopColor="#3979fa" />
                <stop offset="1" stopColor="#071733" />
              </linearGradient>
              <linearGradient id="mist" x2="0" y2="1">
                <stop stopColor="#c4ddff" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path fill="#e1eeff" d="M470 0H1000V300C686 250 763 48 470 0" />
            <path fill="#8dbbff" d="M560 0H1000V294C732 262 788 49 560 0" />
            <path fill="url(#ocean)" d="M658 0H1000V293C772 250 866 47 658 0" />
            <path
              stroke="#ffffff42"
              fill="none"
              d="M744 0C860 79 806 225 1000 284 M798 0C887 93 833 207 1000 276"
            />
            <path
              fill="url(#mist)"
              d="M0 215Q118 135 277 213T560 260L640 300H0Z"
            />
            <path
              fill="url(#mist)"
              d="M0 247Q90 194 228 231T510 268L600 300H0Z"
            />
          </svg>
          <div className="mailSeal">
            <Mail size={42} />
          </div>
          <div className="inviteCopy">
            <small>
              <T>07 / Contact</T>
            </small>
            <h2>
              <T>Let’s work</T>{" "}
              <span>
                <T>together.</T>
              </span>
            </h2>
          </div>
          <div className="inviteAction">
            <Link className="btn" href="/contact">
              <T>Get in Touch</T> <ArrowUpRight />
            </Link>
          </div>
        </div>
      </ContactGrid>
    </>
  );
}
