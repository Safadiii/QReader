"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useSite } from "./LangContext";
import { Phone } from "./Phone";
import { PhoneFrame } from "./PhoneFrame";

/*
 * The hero film. Four AI-made camera moves (scan the till, glide to the table, push in on the phone, pull back
 * out) were cut into 253 still frames. The page pins one canvas to the screen and the scrollbar is the timeline:
 * scroll down and the right frame is drawn, scroll up and it plays backward. All words are real HTML on solid
 * plates, never baked into the footage. The only live product screen is the customer page that rings at the
 * "ready" beat.
 */

const N = 253; // frames per set (every third frame of the four clips, chained end to start)
const dir = (mobile: boolean) => (mobile ? "/film/m/" : "/film/d/");
const url = (mobile: boolean, i: number) => `${dir(mobile)}${String(i + 1).padStart(4, "0")}.jpg`;

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Scroll progress (0..1) → frame position (0..N-1). Each clip gets a quarter of the scroll: it moves for
 *  the first 80% and holds on its last frame for the rest, so the words have a still frame to sit over. */
function framePos(p: number) {
  const seg = Math.min(3, Math.floor(p / 0.25));
  const u = (p - seg * 0.25) / 0.25;
  const move = smooth(clamp(u / 0.8));
  return ((seg + move) / 4) * (N - 1);
}

/** Scroll window each copy block is on screen for. */
const WINDOWS: [number, number][] = [
  [0, 0.12], // hero
  [0.15, 0.3], // scan
  [0.36, 0.55], // wait
  [0.62, 0.8], // ready (the live phone rings here)
  [0.88, 1.01], // start free
];

export function FilmScene() {
  const { t, lang } = useSite();
  const sc = t.scene;
  const root = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const beats = useRef<(HTMLDivElement | null)[]>([]);
  const live = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const pinEl = pin.current;
    const cv = canvas.current;
    if (!el || !pinEl || !cv) return;
    const ctx = cv.getContext("2d", { alpha: false });
    if (!ctx) return; // the poster stays on screen

    const mobile = window.innerWidth < 760;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ---- load the frames, coarse to fine, so scrubbing works long before everything has arrived ----
    const imgs: (HTMLImageElement | undefined)[] = new Array(N);
    const order: number[] = [];
    const seen = new Set<number>();
    for (const step of [32, 16, 8, 4, 2, 1]) {
      for (let i = 0; i < N; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
    }
    if (!seen.has(N - 1)) order.splice(1, 0, N - 1);
    let next = 0;
    let alive = true;
    let ready = false;
    const pump = () => {
      while (alive && active < 6 && next < order.length) {
        const i = order[next++];
        active++;
        const im = new Image();
        im.decoding = "async";
        im.onload = () => {
          imgs[i] = im;
          active--;
          if (!ready) { ready = true; pinEl.dataset.ready = "true"; }
          dirty = true;
          pump();
        };
        im.onerror = () => { active--; pump(); };
        im.src = url(mobile, i);
      }
    };
    let active = 0;
    let dirty = true;

    const near = (i: number) => {
      for (let d = 0; d < N; d++) {
        const a = imgs[i - d];
        if (a) return a;
        const b = imgs[i + d];
        if (b) return b;
      }
      return undefined;
    };

    // ---- the canvas is sized from its own box (the phone address bar changes the window height) ----
    let W = 0;
    let H = 0;
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = pinEl.clientWidth;
      H = pinEl.clientHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      dirty = true;
    };

    const cover = (im: HTMLImageElement, alpha: number) => {
      const s = Math.max(cv.width / im.naturalWidth, cv.height / im.naturalHeight);
      const w = im.naturalWidth * s;
      const h = im.naturalHeight * s;
      ctx.globalAlpha = alpha;
      ctx.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
    };

    let lastF = -1;
    const draw = (f: number) => {
      if (!dirty && Math.abs(f - lastF) < 0.01) return;
      lastF = f;
      dirty = false;
      const lo = Math.floor(f);
      const fr = f - lo;
      const a = near(lo);
      if (!a) return;
      cover(a, 1);
      const b = fr > 0.03 ? near(Math.min(N - 1, lo + 1)) : undefined;
      if (b && b !== a) cover(b, fr); // blend the two neighbouring frames so 8 fps footage scrubs smoothly
      ctx.globalAlpha = 1;
    };

    // ---- copy beats ----
    const apply = (p: number) => {
      WINDOWS.forEach(([a, b], n) => {
        const node = beats.current[n];
        if (!node) return;
        const f = 0.035;
        const o = clamp(Math.min((p - a) / f + (n === 0 ? 9 : 0), (b - p) / f));
        node.style.opacity = o.toFixed(3);
        node.style.transform = `translate3d(0, ${((1 - o) * (p < a + 0.05 ? 24 : -24)).toFixed(1)}px, 0)`;
        node.style.visibility = o > 0.02 ? "visible" : "hidden";
        node.style.pointerEvents = o > 0.6 ? "auto" : "none";
        if (n === 3 && live.current) {
          live.current.style.opacity = o.toFixed(3);
          live.current.style.transform = `translate3d(0, ${((1 - o) * 40).toFixed(1)}px, 0) scale(${(0.94 + 0.06 * o).toFixed(3)})`;
          live.current.style.visibility = o > 0.02 ? "visible" : "hidden";
          live.current.dataset.on = o > 0.5 ? "true" : "false";
        }
      });
      if (hint.current) hint.current.style.opacity = String(clamp(1 - p * 20));
    };

    size();
    pump();
    const ro = new ResizeObserver(size);
    ro.observe(pinEl);

    if (reduce) {
      // no scrub: show one calm still and the copy as a normal list
      pinEl.dataset.reduce = "true";
      const waitFrame = () => { if (imgs[0]) { draw(0); } else requestAnimationFrame(waitFrame); };
      waitFrame();
      return () => { alive = false; ro.disconnect(); };
    }

    // ---- the loop: scroll is read here, never in the scroll event ----
    let target = 0;
    let cur = 0;
    let last = performance.now();
    let raf = 0;
    let visible = true;
    const read = () => {
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      target = total > 0 ? clamp(-r.top / total) : 0;
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible) { last = now; return; } // no drawing while the film is off screen
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      read();
      cur += (target - cur) * (1 - Math.exp(-10 * dt)); // ease toward the scroll position, never snap
      if (Math.abs(target - cur) < 0.0002) cur = target;
      draw(framePos(cur));
      apply(cur);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: "120px 0px" });
    io.observe(el);
    read();
    cur = target;
    apply(cur);
    raf = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  const cta = (
    <div className="mk-cta">
      <Link href="/signup?plan=free&next=/dashboard" className="mk-pill">{t.hero.cta}</Link>
      <Link href="/try" className="mk-pill mk-pill-ghost">{t.hero.try}</Link>
    </div>
  );

  return (
    <section className="film" id="how" ref={root} aria-label={t.story.label}>
      <div className="film-pin" ref={pin} data-ready="false">
        {/* the poster shows at once; the canvas fades in over it on the first real frame */}
        <picture>
          <source media="(max-width: 759px)" srcSet="/film/m/0001.jpg" />
          <img className="film-poster" src="/film/d/0001.jpg" alt="" fetchPriority="high" />
        </picture>
        <canvas className="film-canvas" ref={canvas} aria-hidden />

        <div className="film-live" ref={live} data-on="false" aria-hidden>
          <i className="film-rings"><b /><b /><b /></i>
          <Phone>
            <div className="film-live-pane">
              <PhoneFrame key={`r${lang}`} src={`/try/sample/ready?l=${lang}`} title="QReader" />
            </div>
          </Phone>
        </div>

        <div className="film-beats">
          <div className="film-beat" ref={(n) => { beats.current[0] = n; }}>
            <p className="mk-badge-pill"><i aria-hidden />{t.hero.eyebrow}</p>
            <h1 className="mk-h1" key={lang}>{t.hero.l1} {t.hero.l2}</h1>
            <p className="mk-lede">{t.hero.lede}</p>
            {cta}
            <ul className="mk-chips">{t.hero.chips.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
          {[sc.beats[0], sc.beats[1], sc.beats[2], sc.beats[5]].map((b, n) => (
            <div className="film-beat" key={n} ref={(node) => { beats.current[n + 1] = node; }}>
              <p className="mk-label">{b.k}</p>
              <h2 className="mk-h2">{b.h}</h2>
              <p className="mk-lede">{b.p}</p>
              {n === 3 && cta}
            </div>
          ))}
        </div>

        <div className="mk-scroll" ref={hint} aria-hidden><span>{sc.scroll}</span><i /></div>
      </div>
    </section>
  );
}
