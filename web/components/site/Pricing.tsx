"use client";

import Link from "next/link";
import { useState } from "react";
import { CONTACT, CURRENCY, FEATURED, PRICES, signupHref, type PlanId } from "@/lib/site";
import { Reveal } from "./hooks";
import { useSite } from "./LangContext";

const ORDER: PlanId[] = ["free", "basic", "pro", "custom"];
const money = (n: number) => `${CURRENCY}${n.toLocaleString("tr-TR")}`;

export function Pricing({ heading = true }: { heading?: boolean }) {
  const { t } = useSite();
  const P = t.pricing;
  const [yearly, setYearly] = useState(false);
  return (
    <section className="mk-sec" id="pricing">
      <div className="mk-wrap">
      {heading && (
        <Reveal className="mk-head">
          <p className="mk-label">{P.eyebrow}</p>
          <h2 className="mk-h2">{P.h2}</h2>
          <p className="mk-sub">{P.sub}</p>
        </Reveal>
      )}

      <div className="mk-toggle" role="group" data-yearly={yearly}>
        <i aria-hidden />
        <button aria-pressed={!yearly} onClick={() => setYearly(false)}>{P.monthly}</button>
        <button aria-pressed={yearly} onClick={() => setYearly(true)}>{P.yearly} <em>{P.save}</em></button>
      </div>

      <div className="mk-plans">
        {ORDER.map((id, i) => {
          const plan = P.plans[id];
          const base = PRICES[id];
          const featured = id === FEATURED;
          const shown = base === null ? null : base === 0 ? 0 : yearly ? Math.round((base * 10) / 12) : base;
          return (
            <Reveal key={id} className="mk-plan" delay={i * 70}>
              <div className="mk-plan-in" data-featured={featured}>
                {featured && <span className="mk-badge">{P.popular}</span>}
                <h3>{plan.name}</h3>
                <p className="mk-plan-tag">{plan.tag}</p>
                <div className="mk-price">
                  {shown === null ? (
                    <strong>{P.custom}</strong>
                  ) : (
                    <>
                      <strong key={`${id}${yearly}`} className="mk-num">{money(shown)}</strong>
                      {shown > 0 && <span>{P.perMonth}</span>}
                    </>
                  )}
                </div>
                <small className="mk-bill">
                  {shown === null ? "" : shown === 0 ? P.foreverFree : yearly ? P.billedYear.replace("{p}", money(base! * 10)) : P.billedMonth}
                </small>
                <Link href={id === "custom" ? CONTACT : signupHref(id)} className={featured ? "mk-pill" : "mk-pill mk-pill-ghost"}>
                  {plan.cta}
                </Link>
                <ul>{plan.features.map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
            </Reveal>
          );
        })}
      </div>
      </div>
    </section>
  );
}
