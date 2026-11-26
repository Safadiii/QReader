"use client";

import { Reveal } from "./hooks";
import { useSite } from "./LangContext";

/** Section heading for the try-it lab on the home page. */
export function SiteHead({ k }: { k: "lab" }) {
  const { t } = useSite();
  const c = t[k];
  return (
    <Reveal className="mk-head">
      <p className="mk-label">{c.eyebrow}</p>
      <h2 className="mk-h2">{c.h2}</h2>
      <p className="mk-sub">{c.sub}</p>
    </Reveal>
  );
}

/** Big page title for /pricing and /try. */
export function PageHead({ which }: { which: "pricing" | "try" }) {
  const { t } = useSite();
  const h = which === "pricing" ? t.page.pricingH1 : t.page.tryH1;
  const sub = which === "pricing" ? t.page.pricingSub : t.page.trySub;
  return (
    <Reveal className="mk-head">
      <p className="mk-label">{which === "pricing" ? t.pricing.eyebrow : t.lab.eyebrow}</p>
      <h1 className="mk-h1 mk-h1-md">{h[0]} <em>{h[1]}</em></h1>
      <p className="mk-sub">{sub}</p>
    </Reveal>
  );
}
