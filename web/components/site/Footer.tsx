"use client";

import Link from "next/link";
import { Reveal } from "./hooks";
import { useSite } from "./LangContext";

export function FinalCta() {
  const { t } = useSite();
  return (
    <section className="mk-final">
      <Reveal>
        <h2 className="mk-h2 mk-h2-xl">{t.final.h2}</h2>
        <p className="mk-sub">{t.final.sub}</p>
        <div className="mk-cta mk-cta-c">
          <Link href="/signup?plan=free&next=/dashboard" className="mk-pill">{t.final.cta}</Link>
          <Link href="/try" className="mk-link">{t.final.try} <span aria-hidden>›</span></Link>
        </div>
      </Reveal>
    </section>
  );
}

export function Footer() {
  const { t } = useSite();
  return (
    <footer className="mk-foot">
      <div className="mk-foot-main">
      <div>
        <Link href="/" className="mk-logo"><span className="mk-logo-tile" aria-hidden />QReader</Link>
        <p>{t.foot.tag}</p>
      </div>
      <nav aria-label="Footer">
        <Link href="/#how">{t.nav.how}</Link>
        <Link href="/#benefits">{t.home.nav.benefits}</Link>
        <Link href="/try">{t.nav.try}</Link>
        <Link href="/pricing">{t.nav.pricing}</Link>
        <Link href="/login">{t.nav.signin}</Link>
        <Link href="/kitchen">{t.foot.kitchen}</Link>
      </nav>
      </div>
      <small>{t.foot.copy}</small>
    </footer>
  );
}
