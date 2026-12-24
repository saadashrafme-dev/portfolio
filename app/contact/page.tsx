import { T } from "../language";
import Image from "next/image";
import Form from "./form";
import { profile } from "../data";
import { meta } from "../meta";
export const metadata = meta("Contact", "/contact");
export default function Contact() {
  return (
    <section className="page split">
      <div>
        <div className="contactBio">
          <Image src="/saad.jpg" width={104} height={130} alt="Saad Ashraf" />
          <div>
            <small>
              <T>Contact</T>
            </small>
            <h3>Saad Ashraf</h3>
          </div>
        </div>
        <h1>
          <T>Get in touch</T>
        </h1>
        <p>
          <T>
            Have an AI project in mind, a research question or an employment
            opportunity?
          </T>
        </p>
        <p>
          <T>Phone</T>: <a href="tel:+491791787676">+49 179 1787676</a>
        </p>
        {profile.socials.map((s) => (
          <p key={s.url}>
            <a href={s.url}>{s.name} ↗</a>
          </p>
        ))}
      </div>
      <Form />
    </section>
  );
}
