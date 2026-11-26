"use client";

import { Reveal } from "./hooks";
import { useSite } from "./LangContext";

export function Faq() {
  const { t } = useSite();
  return (
    <section className="mk-sec mk-sec-grey" id="faq">
      <div className="mk-wrap">
      <Reveal className="mk-head">
        <p className="mk-label">{t.faq.eyebrow}</p>
        <h2 className="mk-h2">{t.faq.h2}</h2>
      </Reveal>
      <Reveal className="mk-faq">
        {t.faq.items.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <div className="mk-faq-a"><p>{f.a}</p></div>
          </details>
        ))}
      </Reveal>
      </div>
    </section>
  );
}
