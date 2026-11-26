"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSite } from "./LangContext";
import { Phone } from "./Phone";
import { PhoneFrame } from "./PhoneFrame";
import { chime } from "./sound";

/** Both sides of the counter in one picture. Press "Ready" on the board and the (real) customer page rings. */
export function Hero() {
  const { t, lang } = useSite();
  const b = t.hero.board;
  const [ready, setReady] = useState(false);
  const [touched, setTouched] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // If nobody presses it, press it once for them so the idea is obvious.
  useEffect(() => {
    if (touched || ready) return;
    timer.current = setTimeout(() => setReady(true), 7000);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [touched, ready]);

  const press = () => {
    setTouched(true);
    setReady(true);
    chime();
  };
  const reset = () => { setTouched(true); setReady(false); };

  return (
    <section className="mk-hero">
      <div className="mk-wrap mk-hero-grid">
        <div className="mk-hero-copy">
          <p className="mk-badge-pill mk-in"><i aria-hidden />{t.hero.eyebrow}</p>
          <h1 className="mk-h1 mk-in" key={lang} style={{ animationDelay: "0.08s" }}>{t.hero.l1} {t.hero.l2}</h1>
          <p className="mk-lede mk-in" style={{ animationDelay: "0.16s" }}>{t.hero.lede}</p>
          <div className="mk-cta mk-in" style={{ animationDelay: "0.24s" }}>
            <Link href="/signup?plan=free&next=/dashboard" className="mk-pill">{t.hero.cta}</Link>
            <Link href="/try" className="mk-pill mk-pill-ghost">{t.hero.try}</Link>
          </div>
          <ul className="mk-chips mk-in" style={{ animationDelay: "0.32s" }}>
            {t.hero.chips.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </div>

        <div className="mk-counter" data-ready={ready}>
          <div className="mk-board">
            <header><i aria-hidden /><b>{b.title}</b></header>
            <ul>
              <li data-dim="true"><span>№ 1040</span><em>{b.o1}</em><u>{b.done}</u></li>
              <li data-dim="true"><span>№ 1041</span><em>{b.o2}</em><u>{b.done}</u></li>
              <li data-mine="true"><span>№ 1042</span><em>{b.mine}</em><u data-ready={ready}>{ready ? b.done : b.prep}</u></li>
            </ul>
            <button className="mk-ready" onClick={press} disabled={ready} data-hint={!touched && !ready}>
              {ready ? <>{b.sent}</> : <>{b.btn}</>}
            </button>
            <p className="mk-board-hint">{ready ? <button className="mk-replay" onClick={reset}>{b.reset}</button> : b.hint}</p>
          </div>

          <div className="mk-wire" aria-hidden><i /></div>

          <div className="mk-pocket">
            <div className="mk-rings" aria-hidden><i /><i /><i /></div>
            <Phone>
              <div className="mk-pane" data-on={!ready}><PhoneFrame key={`p${lang}`} src={`/try/sample/preparing?l=${lang}`} title="QReader" /></div>
              <div className="mk-pane" data-on={ready}><PhoneFrame key={`r${lang}`} src={`/try/sample/ready?l=${lang}`} title="QReader" /></div>
            </Phone>
          </div>
        </div>
      </div>
    </section>
  );
}
