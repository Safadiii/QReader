"use client";

import { Reveal } from "./hooks";
import { useSite } from "./LangContext";

export function Setup() {
  const { t } = useSite();
  return (
    <section className="mk-sec mk-sec-grey">
      <div className="mk-wrap">
      <Reveal className="mk-head">
        <p className="mk-label">{t.setup.eyebrow}</p>
        <h2 className="mk-h2">{t.setup.h2}</h2>
      </Reveal>
      <ol className="mk-setup">
        {t.setup.steps.map((s, i) => (
          <Reveal as="li" key={i} delay={i * 100}>
            <b>{i + 1}</b>
            <h3>{s.h}</h3>
            <p>{s.p}</p>
          </Reveal>
        ))}
      </ol>
      </div>
    </section>
  );
}
