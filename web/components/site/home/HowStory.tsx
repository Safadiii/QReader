"use client";

import { useRef } from "react";
import { useSite } from "../LangContext";
import { gsap, MQ, useGsap } from "@/lib/gsap";

/*
 * "How it works": one pinned scene, scrubbed by the scrollbar.
 *   1 Scan  – the phone's camera frames the QR on the receipt, the corners lock, a flash.
 *   2 Wait  – the order page: queue number and a progress bar filling up.
 *   3 Ring  – the till taps "Ready", the screen turns, a notification drops in and the phone rings.
 * Built from HTML/CSS/SVG only. CSS holds the first state; with reduced motion CSS shows the last state and
 * GSAP never runs.
 */

/** A QR-looking 21×21 matrix: three finder squares plus a fixed pseudo-random fill (same on server and client). */
function qrPath() {
  const n = 21;
  const on = (x: number, y: number) => {
    const finder = (fx: number, fy: number) => {
      const dx = x - fx;
      const dy = y - fy;
      if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return null;
      const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
      return ring === 3 || ring <= 1;
    };
    for (const [fx, fy] of [[0, 0], [14, 0], [0, 14]]) {
      const f = finder(fx, fy);
      if (f !== null) return f;
      if (x >= fx - 1 && x <= fx + 7 && y >= fy - 1 && y <= fy + 7) return false; // quiet zone round a finder
    }
    if (y === 6) return x % 2 === 0; // timing rows
    if (x === 6) return y % 2 === 0;
    const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return h - Math.floor(h) > 0.52;
  };
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (on(x, y)) d += `M${x} ${y}h1v1h-1z`;
  return d;
}
const QR = qrPath();

const QrSvg = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="-1 -1 23 23" shapeRendering="crispEdges" aria-hidden>
    <rect x="-1" y="-1" width="23" height="23" fill="#fff" />
    <path d={QR} fill="#181816" />
  </svg>
);

export function HowStory() {
  const { t, lang } = useSite();
  const w = t.home.how;
  const s = w.screen;
  const root = useRef<HTMLElement>(null);

  useGsap(root, () => {
    const mm = gsap.matchMedia();
    mm.add({ wide: MQ.wide, narrow: MQ.narrow }, (ctx) => {
      const wide = !!ctx.conditions?.wide;
      const dim = wide ? 0.32 : 0; // on phones only the current step's text is shown
      const steps = gsap.utils.toArray<HTMLElement>(".hw-step");
      const stage = root.current!.querySelector<HTMLElement>(".hw-stage")!;
      gsap.set(steps, { opacity: (i) => (i === 0 ? 1 : dim) });

      const step = (i: number, at: number) =>
        tl.to(steps, { opacity: (k) => (k === i ? 1 : dim), y: (k) => (wide || k === i ? 0 : k < i ? -10 : 10), duration: 0.5 }, at);

      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: ".hw-pin",
          start: "top top",
          end: () => `+=${Math.round(window.innerHeight * (wide ? 2.4 : 2))}`,
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (st) => { stage.dataset.ring = st.progress > 0.72 ? "true" : "false"; },
        },
      });

      // 1 · scan: the receipt slides in under the camera, the frame locks on, flash
      tl.fromTo(".hw-receipt", { x: wide ? -40 : -24, rotate: -8, opacity: 0.0 }, { x: 0, rotate: -4, opacity: 1, duration: 1 }, 0)
        .to(".hw-cam-qr", { scale: 1, opacity: 1, duration: 1.2 }, 0.3)
        .to(".hw-corner", { borderColor: "#e4572e", scale: 0.94, duration: 0.4 }, 1.6)
        .to(".hw-scanline", { opacity: 0, duration: 0.2 }, 1.7)
        .fromTo(".hw-flash", { opacity: 0 }, { opacity: 0.9, duration: 0.15, ease: "none" }, 2.0)
        .to(".hw-flash", { opacity: 0, duration: 0.4 }, 2.15)
        .to(".hw-rail-fill", { scaleY: 0.33, duration: 2.3, ease: "none" }, 0);

      // 2 · wait: order page, number, progress bar; the receipt goes back in the pocket
      tl.to(".hw-s1", { opacity: 0, duration: 0.4 }, 2.3)
        .fromTo(".hw-s2", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5 }, 2.4)
        .to(".hw-receipt", { x: wide ? -30 : -16, y: 30, rotate: -10, opacity: 0, duration: 0.8 }, 2.4)
        .fromTo(".hw-staff", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6 }, 2.8)
        .fromTo(".hw-bar i", { scaleX: 0.08 }, { scaleX: 0.86, duration: 3, ease: "none" }, 2.9)
        .to(".hw-rail-fill", { scaleY: 0.66, duration: 3.6, ease: "none" }, 2.3);
      step(1, 2.3);

      // 3 · ring: the till taps Ready, the page turns, the notification drops in
      tl.to(".hw-staff-btn", { scale: 0.9, backgroundColor: "#bf4119", duration: 0.25 }, 6.0)
        .to(".hw-staff-btn", { scale: 1, duration: 0.3, ease: "back.out(3)" }, 6.25)
        .to(".hw-bar i", { scaleX: 1, duration: 0.3 }, 6.1)
        .to(".hw-s2", { opacity: 0, duration: 0.4 }, 6.4)
        .fromTo(".hw-s3", { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.5 }, 6.4)
        .fromTo(".hw-notif", { y: -70, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "back.out(1.6)" }, 6.6)
        .to(".hw-rail-fill", { scaleY: 1, duration: 0.8, ease: "none" }, 6.4)
        .to({}, { duration: 2.2 }, 7.2); // hold on the ringing phone before the pin lets go
      step(2, 6.4);
    });
  }, [lang]);

  return (
    <section className="hw" id="how" ref={root} aria-labelledby="hw-title">
      <div className="hw-pin">
        <div className="mk-wrap hw-grid">
          <div className="hw-text">
            <p className="mk-label">{w.k}</p>
            <h2 className="hs-h2 hw-h2" id="hw-title">{w.h}</h2>
            <p className="hw-sub">{w.sub}</p>
            <div className="hw-steps-wrap">
              <span className="hw-rail" aria-hidden><i className="hw-rail-fill" /></span>
              <ol className="hw-steps">
                {w.steps.map((st) => (
                  <li key={st.n} className="hw-step">
                    <span className="hw-step-n">{st.n}</span>
                    <h3>{st.h}</h3>
                    <p>{st.p}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="hw-stage" data-ring="false" aria-hidden>
            <i className="hw-rings"><b /><b /><b /></i>

            <div className="hw-receipt">
              <span className="hw-receipt-shop">{s.shop}</span>
              <span className="hw-receipt-line">{s.order}</span>
              <span className="hw-receipt-num">#24</span>
              <QrSvg className="hw-receipt-qr" />
              <span className="hw-receipt-cut" />
            </div>

            <div className="hw-phone">
              <span className="hw-island" />
              <div className="hw-screen">
                {/* 1 · camera */}
                <div className="hw-s hw-s1">
                  <div className="hw-cam">
                    <QrSvg className="hw-cam-qr" />
                    <span className="hw-corner hw-c1" /><span className="hw-corner hw-c2" />
                    <span className="hw-corner hw-c3" /><span className="hw-corner hw-c4" />
                    <span className="hw-scanline" />
                  </div>
                  <span className="hw-cam-label">{s.scan}</span>
                  <span className="hw-flash" />
                </div>
                {/* 2 · waiting */}
                <div className="hw-s hw-s2">
                  <span className="hw-shop"><i />{s.shop}</span>
                  <span className="hw-wait">{s.wait}</span>
                  <span className="hw-q">{s.queue}</span>
                  <span className="hw-num">24</span>
                  <span className="hw-bar"><i /></span>
                  <span className="hw-order">{s.order}</span>
                  <span className="hw-note">{s.ahead}</span>
                </div>
                {/* 3 · ready */}
                <div className="hw-s hw-s3">
                  <span className="hw-bell">
                    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>
                  </span>
                  <span className="hw-num hw-num-r">24</span>
                  <span className="hw-ready">{s.ready}</span>
                  <span className="hw-note">{s.readyNote}</span>
                </div>
                <div className="hw-notif">
                  <span className="hw-notif-ico" />
                  <span><b>QReader</b> · {s.now}<br /><strong>{s.ready}</strong></span>
                </div>
              </div>
            </div>

            <div className="hw-staff">
              <span className="hw-staff-k">{s.staff}</span>
              <span className="hw-staff-o"><b>#24</b> {s.order}</span>
              <span className="hw-staff-btn">{s.staffBtn}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
