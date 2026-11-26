"use client";

import { TRUSTED } from "@/lib/site";
import { useSite } from "./LangContext";

/** A quiet row of the places that use QReader. Names come from lib/site.ts. */
export function Trusted() {
  const { t } = useSite();
  const row = [...TRUSTED, ...TRUSTED];
  return (
    <section className="mk-trusted" aria-label={t.trusted}>
      <p className="mk-label">{t.trusted}</p>
      <div className="mk-marquee">
        <ul>
          {row.map((p, i) => (
            <li key={i} aria-hidden={i >= TRUSTED.length}>
              {p.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.logo} alt={p.name} height={26} />
              ) : (
                <span className="mk-brand">{p.name}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
