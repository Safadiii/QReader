"use client";

import { useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { gsap, MQ, ScrollTrigger, useGsap } from "@/lib/gsap";
import { CURRENCY, FEATURED, PRICES, demoHref, signupHref, waHref, type PlanId } from "@/lib/site";
import { HOME_COPY, HOME_LANGS, HOME_LANG_COOKIE, type HomeCopy, type HomeLang } from "./copy";
import { AloMini, AloSwap, CheckGlyph, HeroDemo, POSES, poseSrc, useSlider, type Pose } from "./HeroDemo";
import { AloSignal } from "./AloSignal";
import "./alocup.css";

/* The ALO / CUP letterforms from the brand kit (filled paths, no font). */
const L = {
  A: "M0 240 87 0H191L280 240H184L176 216H99L90 240Z M127 142H153L140 96Z",
  L: "M0 0H91V151H190V240H0Z",
  O: "M140-4C52-4 0 29 0 120S52 244 140 244 280 211 280 120 228-4 140-4Z",
  C: "M265 45C237 14 199-4 145-4 57-4 0 44 0 120S57 244 145 244C198 244 238 225 265 194L201 145C188 160 174 168 153 168 126 168 108 148 108 120S126 72 153 72C174 72 188 80 201 95Z",
  U: "M0 0H92V136C92 157 101 168 120 168S148 157 148 136V0H240V137C240 205 194 244 120 244S0 205 0 137Z",
  P: "M0 0H115C192 0 232 37 232 88S192 174 115 174H90V240H0Z",
};

const PLAN_ORDER: PlanId[] = ["free", "basic", "pro", "custom"];

/** The three ways to order. Loyalty and the menu are features, not ways to order. */
const ORDER = ["scan", "car", "table"] as const;
const ORDER_POSE: Record<(typeof ORDER)[number], [Pose, Pose]> = { scan: ["wait", "alert"], car: ["wait", "wave"], table: ["wait", "check"] };
const STEP_POSE: Pose[] = ["check", "wait", "alert"];

/** The opening plays once per visit: a language switch remounts the page but should not replay it. */
let introPlayed = false;

const reduced = () => !!window.matchMedia?.(MQ.reduce).matches;

function Dots() {
  return <span className="dots" />;
}

function Item({ label, value }: { label: string; value: ReactNode }) {
  return (
    <li>
      <span className="l">{label}</span>
      <Dots />
      <span className="v">{value}</span>
    </li>
  );
}

const setCookie = (c: string) => {
  window.document.cookie = c;
};

function LangSwitch({ lang, label }: { lang: HomeLang; label: string }) {
  const router = useRouter();
  const pick = (id: HomeLang) => {
    if (id === lang) return;
    setCookie(`${HOME_LANG_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`);
    router.refresh();
  };
  return (
    <div className="langs" role="group" aria-label={label}>
      {HOME_LANGS.map((l) => (
        <button key={l.id} type="button" lang={l.id} aria-pressed={l.id === lang} aria-label={l.name} onClick={() => pick(l.id)}>
          {l.label}
        </button>
      ))}
    </div>
  );
}

export function AlocupHome({ lang }: { lang: HomeLang }) {
  const t = HOME_COPY[lang];
  const T = t.tickets;
  const rtl = lang === "ar";
  const [sent, setSent] = useState(false);
  const [yearly, setYearly] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const billing = useRef<HTMLDivElement>(null);
  useSlider(billing, yearly ? "y" : "m");
  const money = (n: number) => `${n.toLocaleString("tr-TR")} ${CURRENCY}`;

  /* ------------------------------------------------------------------ page motion */
  useGsap(root, () => {
    const el = root.current!;
    POSES.forEach((n) => {
      const i = new Image();
      i.src = poseSrc(n);
    });
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();

    mm.add(MQ.reduce, () => {
      el.classList.add("intro-done");
    });

    mm.add(MQ.motion, () => {
      /* 1. The opening: eyebrow, headline lines, copy, buttons, then the demo with Alo in it. */
      const intro = q(".intro");
      el.classList.add("intro-done");
      if (!introPlayed) {
        gsap.set(intro, { autoAlpha: 0 });
        const opening = gsap
          // Only a finished opening counts as played: an interrupted one (React remounting) plays again.
          .timeline({ defaults: { ease: "power3.out", duration: 0.6 }, onComplete: () => void (introPlayed = true) })
          .fromTo(q('[data-intro="eyebrow"]'), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45 })
          .fromTo(q('[data-intro="line"]'), { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.09 }, "-=0.25")
          .fromTo(q('[data-intro="copy"]'), { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.08, duration: 0.5 }, "-=0.35")
          .fromTo(q('[data-intro="demo"]'), { y: 28, scale: 0.97, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.7 }, "-=0.55")
          .fromTo(q('[data-intro="alo"]'), { y: 12, scale: 0.9, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.45, ease: "back.out(1.8)" }, "-=0.3");
        // On a struggling device GSAP slows time down to stay smooth; the message must never wait on that.
        const late = window.setTimeout(() => opening.progress(1), 2500);
        opening.eventCallback("onInterrupt", () => window.clearTimeout(late));
      }

      /* 2. Section headings and their supporting lines, once each. */
      q(".sec-head").forEach((head) => {
        gsap.from(head.querySelectorAll(".eyebrow, h2, p, .toggle"), {
          y: 20, autoAlpha: 0, duration: 0.6, ease: "power3.out", stagger: 0.08,
          scrollTrigger: { trigger: head, start: "top 86%", once: true },
        });
      });

      /* 3. How it works: steps follow each other, Alo pops in on each. */
      gsap.from(q(".step"), { y: 24, autoAlpha: 0, duration: 0.6, ease: "power3.out", stagger: 0.12, scrollTrigger: { trigger: q(".steps")[0], start: "top 82%", once: true } });
      gsap.from(q(".step-alo"), { scale: 0.85, autoAlpha: 0, duration: 0.5, ease: "back.out(2)", stagger: 0.12, delay: 0.15, scrollTrigger: { trigger: q(".steps")[0], start: "top 82%", once: true } });

      /* 4. The three ways to order: tickets settle in, then each plays its own short scene once. */
      q(".way").forEach((card, i) => {
        const c = gsap.utils.selector(card);
        const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: "top 82%", once: true }, defaults: { ease: "power3.out" } });
        tl.from(card, { y: 28, rotation: (i % 2 ? 1.6 : -1.6) * (rtl ? -1 : 1), autoAlpha: 0, duration: 0.7, delay: i * 0.1 })
          .fromTo(c(".p-from"), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.3 }, "+=0.15");
        const kind = card.getAttribute("data-way");
        if (kind === "scan") {
          tl.from(c(".mini-receipt"), { yPercent: 60, autoAlpha: 0, duration: 0.5 }, "<-0.2")
            .from(c(".mini-receipt .row"), { x: rtl ? 10 : -10, autoAlpha: 0, stagger: 0.08, duration: 0.3 }, "-=0.2")
            .from(c(".mini-chip"), { scale: 0.6, autoAlpha: 0, duration: 0.4, ease: "back.out(2.4)" });
        } else if (kind === "car") {
          tl.from(c(".mini-car"), { x: rtl ? 70 : -70, autoAlpha: 0, duration: 0.8, ease: "power2.out" }, "<-0.2")
            .to(c(".mini-car"), { y: 2, duration: 0.12, yoyo: true, repeat: 1, ease: "sine.inOut" })
            .from(c(".mini-chip"), { scale: 0.6, autoAlpha: 0, duration: 0.4, ease: "back.out(2.4)" }, "-=0.05");
        } else {
          tl.from(c(".mini-cats span"), { y: 8, autoAlpha: 0, stagger: 0.07, duration: 0.3 }, "<-0.2")
            .fromTo(c(".mini-cats span:nth-child(2)"), { backgroundColor: "rgba(66,29,44,0)", color: "#421d2c" }, { backgroundColor: "#421d2c", color: "#c5e2f0", duration: 0.25 })
            .from(c(".mini-chip"), { x: rtl ? -16 : 16, autoAlpha: 0, duration: 0.45 }, "+=0.1");
        }
        tl.fromTo(c(".p-to"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, "<")
          .from(c(".way-alo"), { y: -5, duration: 0.18, yoyo: true, repeat: 1, ease: "sine.inOut" }, "<");
      });

      /* 5. Pricing, FAQ and the booking ticket. */
      gsap.from(q(".plan"), { y: 24, autoAlpha: 0, duration: 0.6, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: q(".plans")[0], start: "top 85%", once: true } });
      gsap.from(q(".faq details"), { y: 12, autoAlpha: 0, duration: 0.45, ease: "power2.out", stagger: 0.06, scrollTrigger: { trigger: q(".faq-list")[0], start: "top 88%", once: true } });
      gsap.from(q(".cafe .ticket"), { y: 28, rotation: rtl ? 1 : -1, autoAlpha: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: q(".cafe")[0], start: "top 80%", once: true } });

      // If this is torn down mid-way (remount, resize across the motion query), never leave the hero hidden.
      return () => gsap.set(intro, { clearProps: "opacity,visibility,transform" });
    });

    return () => mm.revert();
  }, [lang]);

  /* Mobile menu: Escape closes it and gives focus back to the button. */
  const onMenuKey = (e: React.KeyboardEvent) => {
    if (e.key !== "Escape" || !menu) return;
    setMenu(false);
    menuBtn.current?.focus();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    // The lead goes to our WhatsApp Business chat, ready typed. Without a number it only confirms on screen.
    const f = new FormData(e.currentTarget as HTMLFormElement);
    const link = waHref(`alocup demo: ${f.get("cafe")} · ${f.get("phone")} · ${f.get("city")}`);
    if (link) window.open(link, "_blank", "noopener");
    setSent(true);
  };

  const close = () => setMenu(false);
  // "Text us on WhatsApp": a chat with a ready-typed first message, hidden until a number is set.
  const waText = waHref(t.foot.waMsg);

  return (
    <div className="alo-site" ref={root} lang={lang} dir={rtl ? "rtl" : "ltr"} data-lang={lang} onKeyDown={onMenuKey}>
      <noscript dangerouslySetInnerHTML={{ __html: "<style>.alo-site .intro{opacity:1!important}</style>" }} />
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <g id="alo-mark-h" fill="currentColor">
            <path fillRule="evenodd" transform="translate(0 4)" d={L.A} />
            <path transform="translate(294 4)" d={L.L} />
            <path transform="translate(498 4)" d={L.O} />
            <path transform="translate(792 4)" d={L.C} />
            <path transform="translate(1086 4)" d={L.U} />
            <path transform="translate(1340 4)" d={L.P} />
          </g>
          <g id="alo-cup">
            <path fill="currentColor" d="M7 6h18l-1 3H8z" />
            <path fill="currentColor" d="M9 10h14l-2 16H11z" />
          </g>
        </defs>
      </svg>

      <header className="nav" data-open={menu}>
        <div className="wrap">
          <a className="brand" href="#top" aria-label="alocup">
            <svg className="logo" viewBox="0 0 1572 252" aria-hidden="true">
              <use href="#alo-mark-h" />
            </svg>
          </a>
          <nav className="nav-links" aria-label="alocup">
            <a href="#how">{t.nav.how}</a>
            <a href="#order">{t.nav.order}</a>
            <a href="#loyalty">{t.nav.loyalty}</a>
            <a href="#pricing">{t.nav.pricing}</a>
          </nav>
          <div className="nav-end">
            <div className="nav-lang"><LangSwitch lang={lang} label={t.nav.lang} /></div>
            <a className="btn sm" href={signupHref("free", lang)}>{t.nav.cta}</a>
            <button
              ref={menuBtn}
              type="button"
              className="burger"
              aria-expanded={menu}
              aria-controls="alo-menu"
              aria-label={menu ? t.nav.close : t.nav.menu}
              onClick={() => setMenu((m) => !m)}
            >
              <span aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="menu" id="alo-menu" hidden={!menu}>
          <div className="wrap">
            <nav aria-label={t.nav.menu}>
              <a href="#how" onClick={close}>{t.nav.how}</a>
              <a href="#order" onClick={close}>{t.nav.order}</a>
              <ul className="menu-sub">
                {ORDER.map((f) => (
                  <li key={f}><a href={`#${f}`} onClick={close}>{t.nav[f]}</a></li>
                ))}
              </ul>
              <a href="#menu" onClick={close}>{t.nav.dmenu}</a>
              <a href="#loyalty" onClick={close}>{t.nav.loyalty}</a>
              <a href="#pricing" onClick={close}>{t.nav.pricing}</a>
              <a href="#faq" onClick={close}>{t.nav.faq}</a>
              <a href="#demo" onClick={close}>{t.nav.demo}</a>
            </nav>
            <LangSwitch lang={lang} label={t.nav.lang} />
          </div>
        </div>
      </header>

      <main id="top">
        {/* ---------------- 1. hero: the promise on one side, the product working on the other */}
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <span className="eyebrow intro" data-intro="eyebrow">{t.hero.eyebrow}</span>
              <h1>
                <span className="line intro" data-intro="line">{t.hero.h1[0]}</span>{" "}
                <span className="line intro" data-intro="line">{t.hero.h1[1]}</span>
              </h1>
              <p className="lede intro" data-intro="copy">{t.hero.lede}</p>
              <div className="ctas intro" data-intro="copy">
                <a className="btn" href={signupHref("free", lang)}>{t.hero.cta}</a>
                <a className="btn ghost" href="#demo">{t.hero.cta2}</a>
              </div>
            </div>
            <HeroDemo t={t} />
          </div>
        </section>

        {/* ---------------- 2. how it works */}
        <section className="how" id="how">
          <div className="wrap">
            <div className="sec-head">
              <span className="eyebrow">{t.how.eyebrow}</span>
              <h2>{t.how.h2}</h2>
            </div>
            <ol className="steps">
              {t.how.steps.map((s, i) => (
                <li key={i} className="step">
                  <AloMini className="step-alo" frames={[STEP_POSE[i]]} />
                  <span className="step-n" dir="ltr">{i + 1}</span>
                  <h3>{s.h}</h3>
                  <p>{s.p}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------- 3. three ways to order */}
        <section className="ways" id="order">
          <div className="wrap">
            <div className="sec-head split">
              <div>
                <span className="eyebrow">{t.nav.order}</span>
                <h2>{t.roll.h2[0]} {t.roll.h2[1]}</h2>
              </div>
              <p>{t.roll.p}</p>
            </div>
            <ul className="way-grid">
              {ORDER.map((f, i) => {
                const c = T[f];
                return (
                  <li key={f} className="way" id={f} data-way={f}>
                    <div className="way-top">
                      <span className="way-label"><span dir="ltr">{String(i + 1).padStart(2, "0")}/03</span> · {c.top}</span>
                    </div>
                    <div className="way-scene" aria-hidden="true">
                      <WayScene kind={f} t={t} />
                      <span className="way-alo"><AloSwap from={ORDER_POSE[f][0]} to={ORDER_POSE[f][1]} /></span>
                    </div>
                    <h3>{c.h3[0]} {c.h3[1]}</h3>
                    <p>{c.sub}</p>
                    <ul className="facts">
                      {c.items.map((it, k) => (
                        <Item key={it.l} label={it.l} value={f === "car" && k === 2 ? <span className="plate" dir="ltr">{it.v}</span> : it.v} />
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* ---------------- 4. digital menu */}
        <MenuSection t={t} rtl={rtl} />

        {/* ---------------- 5. loyalty card */}
        <LoyaltySection t={t} rtl={rtl} />

        {/* ---------------- 6. pricing */}
        <section className="pricing" id="pricing">
          <div className="wrap">
            <div className="sec-head split">
              <div>
                <span className="eyebrow">{t.pricing.eyebrow}</span>
                <h2>{t.pricing.h2}</h2>
                <p>{t.pricing.sub}</p>
              </div>
              <div className="toggle has-pill" ref={billing} role="group" aria-label={`${t.pricing.monthly} / ${t.pricing.yearly}`}>
                <span className="pill" aria-hidden="true" />
                <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>{t.pricing.monthly}</button>
                <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>
                  {t.pricing.yearly} <em>{t.pricing.save}</em>
                </button>
              </div>
            </div>
            <ol className="plans">
              {PLAN_ORDER.map((id) => {
                const p = t.pricing.plans[id];
                const base = PRICES[id];
                const shown = base === null ? null : base === 0 ? 0 : yearly ? Math.round((base * 10) / 12) : base;
                const featured = id === FEATURED;
                const href = id === "custom" ? demoHref(`alocup: ${p.name}`, "alocup") : signupHref(id, lang);
                return (
                  <li key={id} className="plan" data-featured={featured}>
                    <div className="plan-name">
                      <h3>{p.name}</h3>
                      {featured && <span className="plan-badge">{t.pricing.popular}</span>}
                    </div>
                    <div className="price">
                      {shown === null ? t.pricing.custom : shown === 0 ? t.pricing.free : <span dir="ltr" key={shown} className="num">{money(shown)}</span>}
                      {shown !== null && shown > 0 && <small>{t.pricing.perMonth}</small>}
                    </div>
                    <p className="plan-tag">
                      {p.tag}
                      {shown !== null && shown > 0 && yearly && <span className="note"> {t.pricing.yearlyNote}</span>}
                    </p>
                    <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
                    <a className={`btn ${featured ? "ink" : "line"}`} href={href}>{p.cta}</a>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* ---------------- 7. FAQ */}
        <section className="faq" id="faq">
          <div className="wrap">
            <div className="sec-head">
              <span className="eyebrow">{t.faq.eyebrow}</span>
              <h2>{t.faq.h2}</h2>
            </div>
            <Faq items={t.faq.items} />
          </div>
        </section>

        {/* ---------------- 8. book a demo: the one big receipt */}
        <section className="cafe" id="demo">
          <div className="wrap">
            <article className="ticket">
              <div className="t-main">
                <div className="t-top"><span>alocup · {t.cafe.top}</span><span>{t.cafe.form.demo}</span></div>
                <h2>{t.cafe.h3[0]} {t.cafe.h3[1]}</h2>
                <p className="sub">{t.cafe.sub}</p>
                <ul className="items">{t.cafe.items.map((it) => <Item key={it.l} label={it.l} value={it.v} />)}</ul>
                <div className="total"><span>{t.cafe.total.l}</span><Dots /><span className="v" dir="ltr">{t.cafe.total.v}</span></div>
              </div>
              <div className="t-stub">
                <div className="stub-label"><span>{t.cafe.stub[0]}</span><span dir="ltr">{t.cafe.stub[1]}</span></div>
                <form onSubmit={onSubmit}>
                  <label htmlFor="f-cafe">{t.cafe.form.cafe}<input id="f-cafe" name="cafe" required autoComplete="organization" placeholder="Kahve Durağı" /></label>
                  <label htmlFor="f-phone">{t.cafe.form.phone}<input id="f-phone" name="phone" type="tel" dir="ltr" required autoComplete="tel" placeholder="05xx xxx xx xx" /></label>
                  <label htmlFor="f-city">
                    {t.cafe.form.city}
                    <select id="f-city" name="city" defaultValue={t.cafe.form.cities[0]}>
                      {t.cafe.form.cities.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </label>
                  <button className="btn ink" type="submit">{t.cafe.form.send}</button>
                  <p className="done" role="status">{sent ? t.cafe.form.done : ""}</p>
                </form>
                {waText && (
                  <a className="btn line wa-text" href={waText} target="_blank" rel="noopener noreferrer">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.1.1.6-.1 1.2Z"/></svg> {t.foot.wa}
                  </a>
                )}
              </div>
            </article>
          </div>
        </section>

        {/* ---------------- 9. closing scene: the Alo Signal */}
        <AloSignal t={t} rtl={rtl} />
      </main>

      <footer>
        <div className="wrap">
          <svg className="bigmark" viewBox="0 -4 780 540" role="img" aria-label="alocup">
            <g fill="currentColor">
              <path fillRule="evenodd" transform="translate(0 4)" d={L.A} />
              <path transform="translate(294 4)" d={L.L} />
              <path transform="translate(498 4)" d={L.O} />
              <path transform="translate(0 290)" d={L.C} />
              <path transform="translate(294 290)" d={L.U} />
              <path transform="translate(548 290)" d={L.P} />
            </g>
          </svg>
          <div className="foot-row">
            <span>alocup.com · {t.foot.tag}</span>
            <span>
              {waText && <><a href={waText} target="_blank" rel="noopener noreferrer">{t.foot.wa}</a> · </>}
              <a href="/login">{t.foot.login}</a> · <a href="/dashboard">{t.foot.dashboard}</a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ================================================================== ordering scenes */

/** Each way to order gets its own small picture. Markup is the finished state; the page timeline animates into it. */
function WayScene({ kind, t }: { kind: (typeof ORDER)[number]; t: HomeCopy }) {
  const d = t.demo;
  if (kind === "scan")
    return (
      <div className="mini">
        <div className="mini-receipt">
          <div className="row"><b dir="ltr">#07</b><span>{d.items[2]}</span></div>
          <div className="row"><span>{d.where.scan}</span><span dir="ltr">08:42</span></div>
        </div>
        <span className="mini-chip"><CheckGlyph /> {d.ready}</span>
      </div>
    );
  if (kind === "car")
    return (
      <div className="mini">
        <span className="mini-car-wrap"><svg className="mini-car" viewBox="0 0 220 86" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          <path d="M10 62V46c0-5 3-8 8-9l26-4 22-18c5-4 10-6 17-6h52c7 0 12 2 17 7l20 19 24 4c6 1 10 5 10 11v12" fill="var(--paper-soft)" />
          <path d="M72 33l16-14c3-2 6-3 10-3h20v17z M126 16h20c4 0 7 1 10 4l13 13h-43z" fill="var(--paper)" />
          <circle cx="54" cy="64" r="14" fill="var(--ink)" /><circle cx="54" cy="64" r="5" fill="var(--paper)" />
          <circle cx="166" cy="64" r="14" fill="var(--ink)" /><circle cx="166" cy="64" r="5" fill="var(--paper)" />
        </svg></span>
        <span className="mini-road" />
        <span className="mini-chip"><CheckGlyph /> {d.onWay} · <span dir="ltr">34 ALO 07</span></span>
      </div>
    );
  return (
    <div className="mini">
      <div className="mini-cats">
        {t.menuSec.cats.map((c) => <span key={c.name}>{c.name}</span>)}
      </div>
      <span className="mini-chip"><CheckGlyph /> {d.where.table} → {d.bar}</span>
    </div>
  );
}

/* ================================================================== digital menu */

function MenuSection({ t, rtl }: { t: HomeCopy; rtl: boolean }) {
  const m = t.menuSec;
  const [cat, setCat] = useState(0);
  const [count, setCount] = useState(0);
  const [sent, setSent] = useState(false);
  const sec = useRef<HTMLElement>(null);
  const cats = useRef<HTMLDivElement>(null);
  useSlider(cats, String(cat));

  /* Entrance: the menu card rises, items follow. Then category changes re-stagger the list. */
  useGsap(sec, () => {
    const mm = gsap.matchMedia();
    mm.add(MQ.motion, () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: sec.current, start: "top 75%", once: true }, defaults: { ease: "power3.out" } });
      tl.from(".menu-card", { y: 28, rotation: rtl ? -1.2 : 1.2, autoAlpha: 0, duration: 0.7 })
        .from(".menu-copy li", { x: rtl ? 12 : -12, autoAlpha: 0, stagger: 0.08, duration: 0.4 }, "-=0.4");
    });
    return () => mm.revert();
  }, []);

  const firstCat = useRef(true);
  useGsap(sec, () => {
    if (firstCat.current) {
      firstCat.current = false;
      return;
    }
    if (reduced()) return;
    gsap.from(".menu-item", { y: 10, autoAlpha: 0, duration: 0.35, ease: "power2.out", stagger: 0.06 });
  }, [cat]);

  const add = (e: MouseEvent<HTMLButtonElement>) => {
    setCount((n) => n + 1);
    setSent(false);
    if (reduced()) return;
    gsap.fromTo(e.currentTarget, { scale: 0.88 }, { scale: 1, duration: 0.35, ease: "back.out(3)" });
    const badge = sec.current?.querySelector(".menu-count");
    if (badge) gsap.fromTo(badge, { scale: 1.35 }, { scale: 1, duration: 0.35, ease: "back.out(3)" });
  };
  const send = () => {
    setSent(true);
    if (reduced()) return;
    requestAnimationFrame(() => {
      const toast = sec.current?.querySelector(".menu-sent");
      if (toast) gsap.from(toast, { y: 12, autoAlpha: 0, duration: 0.4, ease: "back.out(2)" });
    });
  };

  return (
    <section className="dmenu" id="menu" ref={sec}>
      <div className="wrap dmenu-grid">
        <div className="menu-copy sec-head">
          <span className="eyebrow">{m.eyebrow}</span>
          <h2>{m.h2}</h2>
          <p>{m.p}</p>
          <ul className="points">
            {m.points.map((p) => <li key={p}><CheckGlyph /> {p}</li>)}
          </ul>
        </div>

        <div className="menu-card" role="group" aria-label={m.demo}>
          <div className="menu-card-top">
            <span>{t.demo.shop}</span>
            <span>{m.demo}</span>
          </div>
          <div className="menu-cats has-pill" ref={cats} role="group" aria-label={m.eyebrow}>
            <span className="pill" aria-hidden="true" />
            {m.cats.map((c, i) => (
              <button key={c.name} type="button" aria-pressed={cat === i} onClick={() => setCat(i)}>
                {c.name}
              </button>
            ))}
          </div>
          <ul className="menu-items">
            {m.cats[cat].items.map((it) => (
              <li key={it.n} className="menu-item">
                <span className="menu-thumb" aria-hidden="true">{it.n.slice(0, 1)}</span>
                <span className="menu-text"><b>{it.n}</b><small>{it.d}</small></span>
                <span className="menu-price" dir="ltr">{it.p}</span>
                <button type="button" className="menu-add" onClick={add} aria-label={`${m.add}: ${it.n}`}>+</button>
              </li>
            ))}
          </ul>
          <div className="menu-bar">
            {sent ? (
              <span className="menu-sent"><CheckGlyph /> {m.sent} · <span dir="ltr">#12</span></span>
            ) : (
              <>
                <span className="menu-count-line">
                  {m.inOrder.split("{n}")[0]}
                  <span className="menu-count" dir="ltr">{count}</span>
                  {m.inOrder.split("{n}")[1]}
                </span>
                <button type="button" className="btn ink sm" disabled={count === 0} onClick={send}>{m.send}</button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================== loyalty */

function LoyaltySection({ t, rtl }: { t: HomeCopy; rtl: boolean }) {
  const c = t.tickets.loyalty;
  const sec = useRef<HTMLElement>(null);

  /* The card settles in once; then the stamp story plays, rests ~14 s, and plays again, only on screen. */
  useGsap(sec, () => {
    const mm = gsap.matchMedia();
    mm.add(MQ.motion, () => {
      gsap.from(".lc", { y: 30, rotation: rtl ? 5 : -5, autoAlpha: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: ".lc", start: "top 80%", once: true } });
      const story = gsap
        .timeline({ paused: true, repeat: -1, repeatDelay: 14, delay: 0.4, defaults: { ease: "power3.out" } })
        .fromTo(".lc-stamp.old", { scale: 0.3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, stagger: 0.07, ease: "back.out(2)" })
        .set(".lc-count .n7", { autoAlpha: 0 })
        .set(".lc-count .n6", { autoAlpha: 1 })
        .fromTo(".lc-stamp.new", { scale: 1.9, autoAlpha: 0, rotation: -12 }, { scale: 1, autoAlpha: 1, rotation: 0, duration: 0.5, ease: "back.out(3)" }, "+=0.35")
        .to(".lc-count .n6", { autoAlpha: 0, y: -8, duration: 0.2 }, "<0.15")
        .fromTo(".lc-count .n7", { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.25 }, "<0.1")
        .fromTo(".lc-alo", { y: 0 }, { y: -6, duration: 0.18, yoyo: true, repeat: 1, ease: "sine.inOut" }, "<")
        .fromTo(".lc-reward", { scale: 1 }, { scale: 1.08, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.inOut" }, "+=0.3")
        .fromTo(".lc-reward-glow", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, yoyo: true, repeat: 1, repeatDelay: 0.6 }, "<");
      ScrollTrigger.create({
        trigger: ".lc",
        start: "top 85%",
        end: "bottom 15%",
        onToggle: (self) => {
          if (self.isActive) story.play();
          else story.pause();
        },
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section className="loyalty" id="loyalty" ref={sec}>
      <div className="wrap loyalty-grid">
        <div className="sec-head loyalty-copy">
          <span className="eyebrow">{t.loyaltySec.eyebrow}</span>
          <h2>{c.h3[0]} {c.h3[1]}</h2>
          <p>{c.sub}</p>
          <ul className="facts">{c.items.map((it) => <Item key={it.l} label={it.l} value={it.v} />)}</ul>
        </div>

        <div className="lc-wrap">
          <div className="lc" role="img" aria-label={`${t.loyaltySec.eyebrow}: 7 / 10`}>
            <div className="lc-top">
              <span>{t.demo.shop}</span>
              <span className="lc-count" dir="ltr"><span className="n6">6/10</span><span className="n7">7/10</span></span>
            </div>
            <ol className="lc-grid" aria-hidden="true">
              {Array.from({ length: 9 }, (_, k) => (
                <li key={k} className={`lc-stamp ${k < 6 ? "old on" : k === 6 ? "new on" : "empty"}`}>
                  {k < 7 && <svg viewBox="0 0 32 32"><use href="#alo-cup" /></svg>}
                </li>
              ))}
              <li className="lc-reward">
                <span className="lc-reward-glow" />
                <span>{t.free}</span>
              </li>
            </ol>
            <div className="lc-foot">
              <span>{t.loyaltySec.reward}</span>
              <span className="lc-alo"><AloMini frames={["collect"]} /></span>
            </div>
          </div>
          <div className="wallets">
            <span className="wallet"><WalletGlyph /> Apple Wallet</span>
            <span className="wallet"><WalletGlyph /> Google Wallet</span>
          </div>
          <p className="lc-note">{t.loyaltySec.demoNote}</p>
        </div>
      </div>
    </section>
  );
}

/* ================================================================== FAQ */

/** One open at a time; the answer's height is animated so opening and closing feel controlled. */
function Faq({ items }: { items: { q: string; a: string }[] }) {
  const list = useRef<HTMLDivElement>(null);

  const toggle = (e: MouseEvent<HTMLElement>) => {
    e.preventDefault();
    const det = e.currentTarget.parentElement as HTMLDetailsElement;
    const body = det.querySelector<HTMLElement>(".faq-a")!;
    const closeOne = (d: HTMLDetailsElement) => {
      const b = d.querySelector<HTMLElement>(".faq-a")!;
      d.dataset.closing = "true";
      const done = () => {
        d.open = false;
        delete d.dataset.closing;
        gsap.set(b, { clearProps: "all" });
      };
      if (reduced()) return done();
      gsap.to(b, { height: 0, autoAlpha: 0, duration: 0.28, ease: "power2.inOut", overwrite: true, onComplete: done });
    };
    if (det.open && !det.dataset.closing) return closeOne(det);
    list.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((d) => d !== det && closeOne(d));
    delete det.dataset.closing;
    det.open = true;
    if (!reduced()) gsap.fromTo(body, { height: 0, autoAlpha: 0 }, { height: "auto", autoAlpha: 1, duration: 0.36, ease: "power2.out", overwrite: true, clearProps: "height" });
  };

  return (
    <div className="faq-list" ref={list}>
      {items.map((it, i) => (
        <details key={i}>
          <summary onClick={toggle}>
            <span className="faq-q">{it.q}</span>
            <span className="faq-x" aria-hidden="true" />
          </summary>
          <div className="faq-a"><p>{it.a}</p></div>
        </details>
      ))}
    </div>
  );
}

function WalletGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <rect x="3" y="6" width="18" height="13" rx="3" />
      <path d="M3 10h18M15 14.5h3" strokeLinecap="round" />
    </svg>
  );
}
