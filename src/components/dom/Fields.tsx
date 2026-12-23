import { BEAMS } from "@/lib/split";

/** The same three answers in the two trades we start with. */
const TRADES = [
  {
    name: "Vehicles",
    where: "Showrooms and dealer networks",
    said: "Liked the scooter. Wants to know what his old one is worth.",
    answers: ["He asked for an exchange value on Monday. Nobody sent one.", "He thinks the price on road is the price he pays today.", "Give him the exchange value and the EMI in one message."],
  },
  {
    name: "Tea exports",
    where: "Gardens, blenders and buyers abroad",
    said: "Buyer likes the sample. Still waiting for the lab report.",
    answers: ["The report was promised for Tuesday. It hasn’t gone.", "The buyer thinks the price includes freight. It doesn’t.", "Send last season’s report today, with a date for the new one."],
  },
];

const TEAM = [
  ["Aman Alok", "Commercial"],
  ["Ishaan Chadha", "Technology"],
];

export function Fields() {
  return (
    <>
      <div className="fields-of-work">
        <h2>Different trade. Same three answers.</h2>
        <div className="trades">
          {TRADES.map((t) => (
            <article key={t.name}>
              <h3>{t.name}</h3>
              <p className="where">{t.where}</p>
              <blockquote>&ldquo;{t.said}&rdquo;</blockquote>
              <dl>
                {BEAMS.map((b, i) => (
                  <div key={b.id} style={{ "--beam": b.color } as React.CSSProperties}>
                    <dt>{b.name}</dt>
                    <dd>{t.answers[i]}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
        <p className="sample">Example voice notes.</p>
      </div>
      <div className="people">
        <h2>Who you&rsquo;ll work with</h2>
        <ul>
          {TEAM.map(([name, heads]) => (
            <li key={name}>
              <b>{name}</b>
              <span>{heads}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
