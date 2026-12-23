import type { Problem } from "@/lib/enquiry";
import { CONTACT_EMAIL } from "@/lib/site";
import { track } from "@/lib/track";

/** Says what went wrong. If it wasn't the visitor's doing, offers email with their answers filled in. */
export function FormProblem({ problem }: { problem: Problem }) {
  return (
    <p role="alert" className="error">
      {problem.message}
      {problem.mailto && (
        <>
          {" "}
          <a href={problem.mailto} onClick={() => track("email_click", { from: "form" })}>
            Email {CONTACT_EMAIL}
          </a>
        </>
      )}
    </p>
  );
}

/** Said where the details are typed, not only on the privacy page. Opens in a new tab so a half-filled form survives. */
export function PrivacyNote() {
  return (
    <p className="privacy-note">
      We use this only to reply to you, and delete it within 90 days. <a href="/privacy" target="_blank">Privacy</a>
    </p>
  );
}
