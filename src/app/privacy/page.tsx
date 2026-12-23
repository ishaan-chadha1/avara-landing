import type { Metadata } from "next";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy | Avara Intelligence",
  description: "What Avara Intelligence collects on this website, why, and how long it is kept.",
  alternates: { canonical: "/privacy" },
};

const Mail = () => <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

export default function Privacy() {
  return (
    <main className="privacy">
      <a className="mono wordmark" href="/">
        AVARA INTELLIGENCE
      </a>
      <h1>Privacy</h1>
      <p className="lede">
        We collect only what you type into our forms, use it only to reply to you, and delete it within 90 days.
      </p>
      <h2>Who we are</h2>
      <p>
        Avara Intelligence Private Limited, Bengaluru, India, runs this website and is responsible for the details you send us. Write to us
        at <Mail />.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>
          <b>If you ask for a pilot:</b> your name, company, city, what you sell and your WhatsApp number.
        </li>
        <li>
          <b>If you ask for the architecture brief:</b> your email address.
        </li>
        <li>
          <b>If you just visit:</b> which parts of the site were opened, the type of device and the country. This is counted without cookies
          and doesn&rsquo;t tell us who you are.
        </li>
      </ul>
      <p>The sample voice note on this site is played to you. The site never uses your microphone.</p>
      <h2>What we do with it</h2>
      <p>We use your details to reply to your request. We don&rsquo;t sell them, and we don&rsquo;t use them for advertising.</p>
      <h2>Who else handles it</h2>
      <p>
        Vercel hosts the site and counts visits. Google stores the requests you send us, in our email and a spreadsheet. If you message us on
        WhatsApp, WhatsApp&rsquo;s own terms apply. These companies may store data outside India.
      </p>
      <h2>How long we keep it</h2>
      <p>
        Up to 90 days after you send it, then we delete it. If you become a customer, our agreement with you sets out what we keep instead.
      </p>
      <h2>Your choices</h2>
      <p>
        You can ask to see your details, correct them, have them deleted or withdraw your permission at any time. Write to <Mail /> and
        we&rsquo;ll do it. If you aren&rsquo;t happy with our answer, you can complain to the Data Protection Board of India.
      </p>
      <h2>What this page doesn&rsquo;t cover</h2>
      <p>This page is about our website. Our agreements with customers cover what they and their teams record in our products.</p>
      <p className="updated">Last updated 23 December 2026</p>
    </main>
  );
}
