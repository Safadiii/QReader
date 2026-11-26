"use client";

import { useSite } from "../LangContext";

/** Line icons, one per pain. 24px grid, 1.6 stroke, currentColor. */
const ICONS = [
  // a mouth calling out: sound waves
  <svg key="a" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10v4h3l5 4V6L6 10H3Z" /><path d="M15 9.5a3.5 3.5 0 0 1 0 5M17.5 7a7 7 0 0 1 0 10" /></svg>,
  // people bunched at a counter
  <svg key="b" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="7" cy="7" r="2.2" /><circle cx="12" cy="6" r="2.2" /><circle cx="17" cy="7" r="2.2" /><path d="M3.5 15c.4-2.4 1.8-4 3.5-4s3.1 1.6 3.5 4M8.5 14c.4-2.4 1.8-4 3.5-4s3.1 1.6 3.5 4M13.5 15c.4-2.4 1.8-4 3.5-4s3.1 1.6 3.5 4" /><path d="M2 19h20" /></svg>,
  // a pager puck with a coin
  <svg key="c" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="12" height="14" rx="3" /><circle cx="9" cy="11" r="2.5" /><path d="M7 16h4" /><circle cx="18.5" cy="15.5" r="3" /><path d="M18.5 14v3" /></svg>,
];

export function Problem() {
  const { t } = useSite();
  const p = t.home.problem;
  return (
    <section className="hp mk-sec" aria-labelledby="hp-title">
      <div className="mk-wrap">
        <div className="hs-head" data-rv>
          <p className="mk-label">{p.k}</p>
          <h2 className="hs-h2" id="hp-title">{p.h}</h2>
        </div>
        <ol className="hp-list">
          {p.items.map((it, i) => (
            <li key={it.h} className="hp-item" data-rv>
              <span className="hp-ico" aria-hidden>{ICONS[i]}</span>
              <h3>{it.h}</h3>
              <p>{it.p}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
