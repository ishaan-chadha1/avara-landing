import Link from "next/link";

export default function NotFound() {
  return (
    <section className="lost">
      <p className="mono">404 / NOT ON THIS FLOOR</p>
      <h1>This page isn&rsquo;t on the showroom floor.</h1>
      <Link className="pill mono" href="/">
        BACK TO THE FLOOR
      </Link>
    </section>
  );
}
