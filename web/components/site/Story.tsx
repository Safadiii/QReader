"use client";

import { useState } from "react";
import { useSite } from "./LangContext";
import { Phone } from "./Phone";
import { PhoneFrame } from "./PhoneFrame";

const KINDS = ["slip", "preparing", "ready", "car"] as const;

/** How it works, as the product shot: pick a step on the left, the real customer page changes on the phone. Auto-plays. */
export function Story() {
  const { t, lang } = useSite();
  const S = t.story.steps;
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  return (
    <section className="mk-how" id="how">
      <div className="mk-wrap">
        <div className="mk-demo" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)}>
          <div className="mk-demo-list" role="tablist" aria-label={t.story.label}>
            <p className="mk-label">{t.story.label}</p>
            <h2 className="mk-h2">{t.story.h2}</h2>
            <div className="mk-steps">
              {S.map((s, n) => (
                <button key={n} role="tab" aria-selected={n === i} className="mk-step" data-on={n === i} onClick={() => setI(n)}>
                  <span className="mk-step-n">0{n + 1}</span>
                  <span className="mk-step-t">
                    <b>{s.h}</b>
                    <span className="mk-step-p"><span>{s.p}</span></span>
                  </span>
                  {n === i && <i className="mk-bar" data-hold={hold} onAnimationEnd={() => setI((i + 1) % S.length)} />}
                </button>
              ))}
            </div>
          </div>
          <div className="mk-demo-stage">
            <Phone>
              {KINDS.map((k, n) => (
                <div key={`${k}${lang}`} className="mk-pane" data-on={n === i} aria-hidden={n !== i}>
                  <PhoneFrame src={`/try/sample/${k}?l=${lang}`} title={S[n].h} />
                </div>
              ))}
            </Phone>
          </div>
        </div>
      </div>
    </section>
  );
}
