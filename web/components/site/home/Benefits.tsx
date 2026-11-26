"use client";

import { useSite } from "../LangContext";

const Tick = () => (
  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m5 10.5 3.2 3L15 6.5" />
  </svg>
);

/** Two columns: what the owner gets, what the customer gets. */
export function Benefits() {
  const { t } = useSite();
  const b = t.home.benefits;
  return (
    <section className="hb mk-sec mk-sec-grey" id="benefits" aria-labelledby="hb-title">
      <div className="mk-wrap">
        <div className="hs-head" data-rv>
          <p className="mk-label">{b.k}</p>
          <h2 className="hs-h2" id="hb-title">{b.h}</h2>
        </div>
        <div className="hb-grid">
          {[b.owner, b.guest].map((col, n) => (
            <div key={col.t} className="hb-col" data-tone={n === 0 ? "owner" : "guest"} data-rv>
              <h3 className="hb-col-t">{col.t}</h3>
              <ul>
                {col.items.map((it) => (
                  <li key={it.h}>
                    <span className="hb-tick"><Tick /></span>
                    <span>
                      <b>{it.h}</b>
                      <span>{it.p}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
