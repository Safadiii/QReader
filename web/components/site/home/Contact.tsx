"use client";

import Link from "next/link";
import { useSite } from "../LangContext";
import { demoHref, signupHref, SUPPORT } from "@/lib/site";
import { WaButton } from "./WaButton";

/** Closing call to action: try free, book a demo, WhatsApp (when a number is set), email. */
export function Contact() {
  const { t } = useSite();
  const c = t.home.contact;
  const h = t.home.hero;
  return (
    <section className="hc" id="contact" aria-labelledby="hc-title">
      <div className="mk-wrap hc-in" data-rv>
        <p className="mk-label">{c.k}</p>
        <h2 className="hs-h2 hc-h2" id="hc-title">{c.h}</h2>
        <p className="hc-sub">{c.sub}</p>
        <div className="hh-cta hc-cta">
          <Link href={signupHref("free")} className="mk-pill hh-pill hc-primary">{h.primary}<span aria-hidden className="hh-arrow">→</span></Link>
          <a href={demoHref(c.waText, c.demoSubject)} className="mk-pill mk-pill-ghost hh-pill hc-ghost">{h.demo}</a>
          <WaButton text={c.waText} label={h.whatsapp} />
        </div>
        <p className="hc-mail">
          {c.email}: <a href={`mailto:${SUPPORT.email}`} className="mk-link">{SUPPORT.email}</a>
        </p>
      </div>
    </section>
  );
}
