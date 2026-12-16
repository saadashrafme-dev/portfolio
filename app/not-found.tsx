import { T } from "./language";
import Link from "next/link";
export default function Missing() {
  return (
    <section className="page">
      <small>404</small>
      <h1>
        <T>Page not found</T>
      </h1>
      <Link className="btn" href="/">
        <T>Return home</T>
      </Link>
    </section>
  );
}
