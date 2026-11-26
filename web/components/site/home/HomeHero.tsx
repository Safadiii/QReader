"use client";

import Link from "next/link";
import { useRef } from "react";
import { useSite } from "../LangContext";
import { gsap, MQ, useGsap } from "@/lib/gsap";
import { demoHref, signupHref } from "@/lib/site";
import { WaButton } from "./WaButton";

/** Hero: owner-facing promise on the left, the moment itself (a phone ringing on a café table) on the right. */
export function HomeHero() {
  const { t, lang } = useSite();
  const h = t.home.hero;
  const c = t.home.contact;
  const root = useRef<HTMLElement>(null);

  useGsap(root, () => {
    const mm = gsap.matchMedia();
    mm.add(MQ.motion, () => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.to("[data-hi]", { opacity: 1, y: 0, duration: 0.9, stagger: 0.07 })
        .fromTo(".hh-photo", { clipPath: "inset(12% 8% 12% 8% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 28px)", duration: 1.2, ease: "power4.out" }, 0.1)
        .fromTo(".hh-photo img", { scale: 1.12 }, { scale: 1, duration: 1.6, ease: "power3.out" }, 0.1)
        .fromTo(".hh-notif", { opacity: 0, y: -18, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: "back.out(1.8)" }, 0.9);
    });
  }, [lang]);

  return (
    <section className="hh" ref={root} aria-labelledby="hh-title">
      <div className="mk-wrap hh-grid">
        <div className="hh-copy">
          <p className="hh-eyebrow" data-hi><i aria-hidden />{h.eyebrow}</p>
          <h1 className="hh-h1" id="hh-title">
            <span data-hi>{h.h1a}</span> <span data-hi className="hh-h1-b">{h.h1b}</span>
          </h1>
          <p className="hh-lede" data-hi>{h.lede}</p>
          <div className="hh-cta" data-hi>
            <Link href={signupHref("free")} className="mk-pill hh-pill">{h.primary}<span aria-hidden className="hh-arrow">→</span></Link>
            <a href={demoHref(c.waText, c.demoSubject)} className="mk-pill mk-pill-ghost hh-pill">{h.demo}</a>
            <WaButton text={c.waText} label={h.whatsapp} compact />
          </div>
          <ul className="hh-chips" data-hi>
            {h.chips.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </div>

        <div className="hh-visual">
          <div className="hh-photo">
            <picture>
              <source media="(max-width: 899px)" srcSet="/home/ring-640.jpg" />
              <img src="/home/ring-1280.jpg" alt={h.photoAlt} width={1280} height={720} fetchPriority="high" decoding="async" />
            </picture>
          </div>
          <div className="hh-notif" role="img" aria-label={`${h.ready} ${h.readyNote}`}>
            <span className="hh-notif-ico" aria-hidden><i /></span>
            <span className="hh-notif-body">
              <span className="hh-notif-top"><b>{h.notif}</b><small>{h.now}</small></span>
              <strong>{h.ready}</strong>
              <span>{h.readyNote}</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
