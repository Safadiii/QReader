"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { QrCode } from "@/components/display/QrCode";
import { useSite } from "./LangContext";
import { PhoneFrame } from "./PhoneFrame";
import { chime } from "./sound";

/*
 * The hero film. The scrollbar is a timeline: one phone, a receipt slip and a counter tablet sit in a CSS 3D
 * world, and a table of cues moves the camera and the objects between scroll stops. Scrolling up plays it back.
 * Everything is plain HTML and CSS transforms (no canvas), and the screens are the real customer pages.
 */

const KEYS = [
  "fx", "fy", "s", "crx", "cry", // camera focus point, zoom, tilt, turn
  "px", "py", "prx", "pry", "prz", "ps", // phone
  "ex", // teardown amount 0..1
  "sx", "sy", "srot", "sry", "sop", "ss", // slip
  "tx", "ty", "top", "ts", // tablet
] as const;
type Key = (typeof KEYS)[number];
type Cue = Partial<Record<Key, number>>;

const BASE: Record<Key, number> = {
  fx: 0, fy: 0, s: 1, crx: 0, cry: 0,
  px: 0, py: 0, prx: 4, pry: -12, prz: 0, ps: 1,
  ex: 0,
  sx: -215, sy: 90, srot: -8, sry: 0, sop: 1, ss: 0.9,
  tx: 360, ty: 90, top: 0, ts: 0.9,
};

/** One row per scroll stop: where the camera is and what each object is doing. */
const CUE_TABLE: [number, Cue][] = [
  [0.0, {}], // hero: wide, slip beside a slightly turned phone
  [0.1, { pry: -8 }],
  [0.2, { fx: -215, fy: 70, s: 1.75, srot: 0, ss: 1, sry: 14, pry: -24, prx: 4 }], // scan: push in on the QR
  [0.3, { fx: -120, fy: 0, s: 1.3, cry: -10, sx: -60, sy: 40, srot: 6, sop: 0, ss: 0.7, pry: -8 }], // slip is read, pull back
  [0.42, { fx: 0, s: 1.15, cry: 14, pry: 8, prx: 2, sx: -20, sop: 0 }], // wait: slow orbit
  [0.56, { fy: -30, s: 1.9, cry: 0, pry: 0, prx: 0, sop: 0 }], // ready: the screen fills the frame
  [0.64, { fy: 0, s: 1.15, cry: 0, pry: 0, sop: 0 }],
  [0.72, { s: 1.12, crx: 6, cry: -26, pry: 0, ex: 1, sop: 0 }], // teardown: layers lift apart, labeled
  [0.8, { s: 1.0, crx: 0, cry: 0, ex: 0, pry: -6, sop: 0 }],
  [0.86, { fx: 160, fy: 20, s: 0.95, px: -60, pry: -10, top: 1, tx: 300, ty: 80, ts: 1 }], // counter: the tablet slides in
  [0.93, { fx: 160, fy: 20, s: 0.95, px: -60, pry: -10, top: 1, tx: 300, ty: 80, ts: 1 }],
  [1.0, { fx: 0, fy: 0, s: 1, px: 0, pry: -12, top: 0, tx: 420, ty: 90, ts: 0.9 }], // home: whole again
];

const FILLED: number[][] = (() => {
  const cur = { ...BASE };
  return CUE_TABLE.map(([at, c]) => {
    Object.assign(cur, c);
    return [at, ...KEYS.map((k) => cur[k])];
  });
})();

const smooth = (t: number) => t * t * (3 - 2 * t);

function blend(p: number): Record<Key, number> {
  let i = 0;
  while (i < FILLED.length - 2 && p > FILLED[i + 1][0]) i++;
  const a = FILLED[i];
  const b = FILLED[i + 1];
  const t = Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0] || 1)));
  const e = smooth(t);
  const out = {} as Record<Key, number>;
  KEYS.forEach((k, n) => {
    out[k] = a[n + 1] + (b[n + 1] - a[n + 1]) * e;
  });
  return out;
}

/** The beats (copy blocks) and the scroll window each one is on screen for. */
const WINDOWS: [number, number][] = [[0, 0.12], [0.12, 0.3], [0.3, 0.48], [0.48, 0.64], [0.64, 0.8], [0.8, 0.92], [0.92, 1.01]];

function screenAt(p: number): "off" | "prep" | "ready" {
  if (p < 0.27) return "off";
  if (p < 0.5) return "prep";
  if (p < 0.8) return "ready";
  if (p < 0.9) return "prep"; // the counter beat: before the tap
  return "ready";
}

export function Scene() {
  const { t, lang } = useSite();
  const sc = t.scene;
  const root = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const cam = useRef<HTMLDivElement>(null);
  const phone = useRef<HTMLDivElement>(null);
  const slip = useRef<HTMLDivElement>(null);
  const tab = useRef<HTMLDivElement>(null);
  const beats = useRef<(HTMLDivElement | null)[]>([]);
  const hint = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const pinEl = pin.current;
    const camEl = cam.current;
    const phoneEl = phone.current;
    const slipEl = slip.current;
    const tabEl = tab.current;
    if (!el || !pinEl || !camEl || !phoneEl || !slipEl || !tabEl) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = pinEl.clientWidth;
    let H = pinEl.clientHeight;
    let mobile = W < 760;
    let u = 1;
    let ox = 0;
    let oy = 0;
    const layout = () => {
      W = pinEl.clientWidth;
      H = pinEl.clientHeight;
      mobile = W < 760;
      if (mobile) {
        u = Math.max(0.35, Math.min(W / 430, (H - 280) / 700));
        ox = 0;
        oy = (H - 250) / 2 - H / 2 + 8;
      } else {
        u = Math.max(0.4, Math.min(W / 1250, H / 740));
        ox = W * 0.22;
        oy = 8;
      }
    };

    const shown = { screen: "", press: "" };
    const apply = (p: number) => {
      const v = blend(p);
      if (mobile) {
        // Narrow screens: keep everything inside the width. The tablet sits under the phone instead of beside it.
        v.sx *= 0.5;
        v.fx *= 0.5 * (1 - v.top);
        v.px *= 1 - v.top;
        v.py -= 40 * v.top;
        v.tx -= 300;
        v.ty += 215 * v.top;
        v.ts *= 0.9;
      }
      // On phones the zoom is toned down so the phone never runs into the copy underneath it.
      const s = mobile ? 1 + (v.s - 1) * 0.32 : v.s;
      const sEx = mobile ? s * (1 - 0.3 * v.ex) : s;
      camEl.style.transform = `translate3d(${ox}px, ${oy}px, 0) scale(${u * sEx}) rotateX(${v.crx}deg) rotateY(${v.cry}deg) translate3d(${-v.fx}px, ${-v.fy}px, 0)`;
      phoneEl.style.transform = `translate3d(${v.px}px, ${v.py}px, 0) rotateX(${v.prx}deg) rotateY(${v.pry}deg) rotateZ(${v.prz}deg) scale(${v.ps})`;
      phoneEl.style.setProperty("--ex", v.ex.toFixed(3));
      slipEl.style.transform = `translate3d(${v.sx}px, ${v.sy}px, 0) rotateY(${v.sry}deg) rotateZ(${v.srot}deg) scale(${v.ss})`;
      slipEl.style.opacity = String(Math.max(0, Math.min(1, v.sop)));
      tabEl.style.transform = `translate3d(${v.tx}px, ${v.ty}px, 0) rotateY(-14deg) scale(${v.ts})`;
      tabEl.style.opacity = String(Math.max(0, Math.min(1, v.top)));

      const screen = screenAt(p);
      const press = p >= 0.9 ? "1" : "0";
      if (screen !== shown.screen) {
        pinEl.dataset.screen = screen;
        shown.screen = screen;
        if (screen === "ready") {
          phoneEl.classList.remove("p3-buzz");
          void phoneEl.offsetWidth; // restart the buzz
          phoneEl.classList.add("p3-buzz");
        }
      }
      if (press !== shown.press) {
        pinEl.dataset.press = press;
        shown.press = press;
      }

      WINDOWS.forEach(([a, b], n) => {
        const node = beats.current[n];
        if (!node) return;
        const f = 0.035;
        const o = Math.max(0, Math.min(1, Math.min((p - a) / f + (n === 0 ? 9 : 0), (b - p) / f)));
        node.style.opacity = o.toFixed(3);
        node.style.transform = `translate3d(0, ${((1 - o) * (p < a + 0.05 ? 22 : -22)).toFixed(1)}px, 0)`;
        node.style.visibility = o > 0.02 ? "visible" : "hidden";
        node.style.pointerEvents = o > 0.6 ? "auto" : "none";
      });
      if (hint.current) hint.current.style.opacity = String(Math.max(0, 1 - p * 20));
    };

    layout();
    if (reduce) {
      pinEl.dataset.reduce = "true";
      apply(0.56);
      const ro = new ResizeObserver(() => { layout(); apply(0.56); });
      ro.observe(pinEl);
      return () => ro.disconnect();
    }

    let target = 0;
    let cur = 0;
    let last = performance.now();
    let raf = 0;
    let visible = true;
    const read = () => {
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      target = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      read();
      const k = 1 - Math.exp(-9 * dt); // the camera eases toward the scroll position and never snaps
      cur += (target - cur) * k;
      if (Math.abs(target - cur) < 0.0002) cur = target;
      apply(cur);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: "100px 0px" });
    io.observe(el);
    const ro = new ResizeObserver(layout);
    ro.observe(pinEl);
    read();
    cur = target;
    apply(cur);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  const press = () => {
    chime();
    const ph = phone.current;
    if (ph) {
      ph.classList.remove("p3-buzz");
      void ph.offsetWidth;
      ph.classList.add("p3-buzz");
    }
  };

  const tb = sc.tablet;
  const parts = [
    { k: "coming", y: 74, x: -1, label: sc.parts.coming },
    { k: "stamps", y: 36, x: -1, label: sc.parts.stamps },
    { k: "track", y: 18, x: 1, label: sc.parts.track },
    { k: "lang", y: 88, x: 1, label: sc.parts.lang },
  ];

  return (
    <section className="mk-scene" id="how" ref={root} aria-label={t.story.label}>
      <div className="mk-pin" ref={pin} data-screen="off" data-press="0">
        <div className="mk-stage">
          <div className="mk-cam" ref={cam}>
            {/* the receipt slip */}
            <div className="sl" ref={slip} aria-hidden>
              <div className="sl-in">
                <small>{t.ticket.shop}</small>
                <b>№ 1042</b>
                <i className="sl-rule" />
                <div className="sl-qr"><QrCode value="https://qreader.app/t/demo" /></div>
                <span className="sl-cap">{sc.slip}</span>
              </div>
              <i className="sl-edge" />
            </div>

            {/* the phone */}
            <div className="p3" ref={phone}>
              <div className="p3-in">
                <i className="p3-rings" aria-hidden><b /><b /><b /></i>
                <div className="p3-back">
                  {Array.from({ length: 9 }, (_, n) => (
                    <i key={n} className="p3-edge" style={{ transform: `translateZ(${-(n + 1) * 1.5}px)`, filter: `brightness(${1 - n * 0.045})` }} />
                  ))}
                  <i className="p3-body" />
                </div>
                <div className="p3-front">
                  <div className="p3-screen">
                    <div className="p3-pane" data-k="prep"><PhoneFrame key={`p${lang}`} src={`/try/sample/preparing?l=${lang}`} title="QReader" /></div>
                    <div className="p3-pane" data-k="ready"><PhoneFrame key={`r${lang}`} src={`/try/sample/ready?l=${lang}`} title="QReader" /></div>
                  </div>
                  <i className="p3-island" />
                </div>
                <div className="p3-tags" aria-hidden>
                  {parts.map((pt) => (
                    <span key={pt.k} className="p3-tag" data-side={pt.x} style={{ top: `${pt.y}%` }}>
                      <i />{pt.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* the counter tablet */}
            <div className="tb" ref={tab}>
              <div className="tb-in">
                <header><i aria-hidden /><b>{tb.title}</b></header>
                <ul>
                  <li data-dim="true"><span>№ 1040</span><em>{tb.o1}</em><u>{tb.done}</u></li>
                  <li data-dim="true"><span>№ 1041</span><em>{tb.o2}</em><u>{tb.done}</u></li>
                  <li data-mine="true"><span>№ 1042</span><em>{tb.mine}</em><u className="tb-st"><span className="a">{tb.prep}</span><span className="b">{tb.done}</span></u></li>
                </ul>
                <button className="tb-btn" onClick={press} tabIndex={-1}>
                  <span className="a">{tb.btn}</span>
                  <span className="b">{tb.sent}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mk-beats">
          <div className="mk-beat" ref={(n) => { beats.current[0] = n; }}>
            <p className="mk-badge-pill"><i aria-hidden />{t.hero.eyebrow}</p>
            <h1 className="mk-h1" key={lang}>{t.hero.l1} {t.hero.l2}</h1>
            <p className="mk-lede">{t.hero.lede}</p>
            <div className="mk-cta">
              <Link href="/signup?plan=free&next=/dashboard" className="mk-pill">{t.hero.cta}</Link>
              <Link href="/try" className="mk-pill mk-pill-ghost">{t.hero.try}</Link>
            </div>
            <ul className="mk-chips">{t.hero.chips.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
          {sc.beats.map((b, n) => (
            <div className="mk-beat" key={n} ref={(node) => { beats.current[n + 1] = node; }}>
              <p className="mk-label">{b.k}</p>
              <h2 className="mk-h2">{b.h}</h2>
              <p className="mk-lede">{b.p}</p>
              {n === sc.beats.length - 1 && (
                <div className="mk-cta">
                  <Link href="/signup?plan=free&next=/dashboard" className="mk-pill">{t.hero.cta}</Link>
                  <Link href="/try" className="mk-pill mk-pill-ghost">{t.hero.try}</Link>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mk-scroll" ref={hint} aria-hidden><span>{sc.scroll}</span><i /></div>
      </div>
    </section>
  );
}
