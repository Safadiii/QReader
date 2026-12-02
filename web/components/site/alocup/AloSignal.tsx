"use client";

import { useRef, useState } from "react";
import { gsap, MQ, useGsap } from "@/lib/gsap";
import type { HomeCopy } from "./copy";
import { AloMini } from "./HeroDemo";

const reduced = () => !!window.matchMedia?.(MQ.reduce).matches;

/** The takeaway cup: ivory cup and lid, baby-blue sleeve with the alocup mark, three steam strokes. */
function Cup({ item }: { item: string }) {
  return (
    <svg className="sg-cup" viewBox="0 0 260 350" aria-hidden="true">
      <g className="sg-steam" fill="none" stroke="var(--paper)" strokeWidth="4" strokeLinecap="round" opacity="0.7">
        <path d="M100 52C88 40 112 30 100 14" />
        <path d="M130 48C118 34 142 22 130 4" />
        <path d="M160 52C148 40 172 30 160 14" />
      </g>
      <path d="M72 92Q72 68 98 64H162Q188 68 188 92Z" fill="var(--ivory)" />
      <rect x="48" y="90" width="164" height="22" rx="11" fill="var(--ivory)" />
      <path d="M52 112H208L192 322Q191 334 179 334H81Q69 334 68 322Z" fill="var(--ivory)" />
      {/* light fold shading, burgundy at low opacity (no extra colours) */}
      <path d="M52 112H72L88 334H81Q69 334 68 322Z" fill="var(--ink)" opacity="0.07" />
      <path d="M62.4 172H197.6L190.6 262H69.4Z" fill="var(--paper)" />
      <svg x="80" y="208" width="100" height="16" viewBox="0 0 1572 252" color="var(--ink)">
        <use href="#alo-mark-h" />
      </svg>
      <text x="130" y="296" textAnchor="middle" className="sg-cup-tag" fill="var(--ink)">
        {`#07 · ${item}`}
      </text>
    </svg>
  );
}

/** Speech shape and its still ripple lines; the three .sg-ring ellipses are the ones that expand. */
function Bubble({ word }: { word: string }) {
  return (
    <div className="sg-bubble-wrap">
      <svg className="sg-rings" viewBox="0 0 400 260" aria-hidden="true" fill="none" stroke="var(--paper)">
        <ellipse cx="200" cy="130" rx="150" ry="96" strokeWidth="1.5" opacity="0.28" />
        <ellipse cx="200" cy="130" rx="188" ry="120" strokeWidth="1.5" opacity="0.16" />
        <ellipse className="sg-ring" cx="200" cy="130" rx="120" ry="78" strokeWidth="2" />
        <ellipse className="sg-ring" cx="200" cy="130" rx="120" ry="78" strokeWidth="2" />
        <ellipse className="sg-ring" cx="200" cy="130" rx="120" ry="78" strokeWidth="2" />
      </svg>
      <div className="sg-bubble">
        <svg viewBox="0 0 220 160" aria-hidden="true">
          <rect x="8" y="8" width="204" height="116" rx="58" fill="var(--paper)" />
          <path d="M150 114L190 154L178 108Z" fill="var(--paper)" />
        </svg>
        <span className="sg-word">{word}</span>
      </div>
    </div>
  );
}

/**
 * Closing scene, "The Alo Signal": a takeaway cup sends one little "alo!" to a guest's phone. A pure
 * illustration: local state only, no orders, notifications, audio or requests. One GSAP timeline runs
 * per press; presses while it plays are ignored, and everything is reverted on unmount.
 */
export function AloSignal({ t, rtl }: { t: HomeCopy; rtl: boolean }) {
  const s = t.signal;
  const root = useRef<HTMLElement>(null);
  const ctx = useRef<gsap.Context | null>(null);
  const playing = useRef(false);
  // 0 = being prepared, 1 = the alo arrived (notification, ready), 2 = the guest answered
  const [step, setStep] = useState<0 | 1 | 2>(0);

  useGsap(root, (c) => {
    ctx.current = c;
  }, []);

  const send = () => {
    if (playing.current) return;
    const el = root.current;
    if (!el) return;
    if (reduced()) {
      // No travel, bounce, ripples or vibration: just the new state.
      setStep(1);
      setStep(2);
      return;
    }
    playing.current = true;
    setStep(0);

    const q = gsap.utils.selector(el);
    const narrow = window.matchMedia("(max-width: 899px)").matches;
    const dot = el.querySelector<HTMLElement>(".sg-dot")!;
    const phone = el.querySelector<HTMLElement>(".sg-phone")!;
    const d = dot.getBoundingClientRect();
    const p = phone.getBoundingClientRect();
    // Travel from the bubble toward the phone: sideways on wide screens (mirrored in RTL), downwards when stacked.
    const dx = (rtl ? p.right - 36 : p.left + 36) - (d.left + d.width / 2);
    const dy = p.top + 40 - (d.top + d.height / 2);

    ctx.current?.add(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          playing.current = false;
          gsap.set([dot, ...q(".sg-ring")], { clearProps: "all" });
        },
      });
      // 1. the cup lifts and settles with one restrained bounce
      tl.to(q(".sg-cup"), { y: -14, duration: 0.25, ease: "power2.out" }, 0);
      tl.to(q(".sg-cup"), { y: 0, duration: 0.55, ease: "back.out(2.4)" }, 0.25);
      // 2. the "alo!" shape pops once
      tl.fromTo(q(".sg-bubble"), { scale: 1 }, { scale: 1.12, duration: 0.18, ease: "power2.out", yoyo: true, repeat: 1 }, 0.3);
      // 3. rings expand and fade
      tl.fromTo(q(".sg-ring"), { scale: 0.7, opacity: 0.75, transformOrigin: "50% 50%" }, { scale: 1.45, opacity: 0, duration: 0.9, ease: "power1.out", stagger: 0.14 }, 0.34);
      // 4. a small dot travels toward the phone
      tl.fromTo(dot, { autoAlpha: 1, x: 0, y: 0, scale: 1 }, { x: narrow ? 0 : dx, y: narrow ? dy : 0, duration: 0.6, ease: "power1.inOut" }, 0.5);
      tl.to(dot, { autoAlpha: 0, scale: 0.4, duration: 0.15 }, 1.05);
      // 5. the phone gives one brief shake
      tl.to(phone, { keyframes: { x: [-4, 4, -3, 2, 0] }, duration: 0.3, ease: "none" }, 1.1);
      // 6-8. notification arrives, status and message change
      tl.call(() => setStep(1), undefined, 1.1);
      tl.fromTo(q(".sg-notif"), { y: -26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35, ease: "power2.out", clearProps: "transform,opacity,visibility" }, 1.12);
      // 9. "On my way" answers
      tl.call(() => setStep(2), undefined, 1.5);
      tl.fromTo(q(".sg-reply"), { y: 10, scale: 0.9, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.3, ease: "back.out(2)", clearProps: "transform,opacity,visibility" }, 1.5);
    });
  };

  const ready = step >= 1;
  return (
    <section className="signal" id="signal" ref={root} data-step={step} aria-labelledby="sg-title">
      <div className="wrap">
        <header className="sg-head">
          <span className="eyebrow">{s.eyebrow}</span>
          <h2 id="sg-title">
            <span>{s.h2[0]}</span>
            <span>{s.h2[1]}</span>
          </h2>
          <p>{s.p}</p>
        </header>

        <div className="sg-scene">
          <figure className="sg-fig sg-cup-fig">
            <Cup item={s.item} />
            <figcaption>{s.cupLabel}</figcaption>
          </figure>

          <div className="sg-mid">
            <Bubble word={s.alo} />
            <span className="sg-dot" aria-hidden="true" />
          </div>

          <figure className="sg-fig sg-phone-fig">
            <div className="sg-phone">
              <div className="sg-screen">
                <div className="sg-notif" aria-hidden={!ready}>
                  <span className="ic" aria-hidden="true">
                    <svg viewBox="0 0 32 32"><use href="#alo-cup" /></svg>
                  </span>
                  <span>
                    <small>{s.notif[0]}</small>
                    <b>{s.notif[1]}</b>
                  </span>
                </div>
                <div className="sg-top">
                  <span>{s.cafe}</span>
                  <span>
                    {s.order} 07
                  </span>
                </div>
                <div className="sg-order">
                  <b className="sg-num" dir="ltr">#07</b>
                  <span>
                    {s.item} · {s.where}
                  </span>
                </div>
                <AloMini frames={[ready ? "alert" : "wait"]} className="sg-alo" />
                <span className="sg-status" data-ready={ready}>
                  <i aria-hidden="true" />
                  {ready ? s.status[1] : s.status[0]}
                </span>
                <p className="sg-msg">{ready ? s.msg[1] : s.msg[0]}</p>
                <span className="sg-reply" aria-hidden={step < 2}>{s.reply}</span>
              </div>
            </div>
            <figcaption>{s.phoneLabel}</figcaption>
          </figure>
        </div>

        <div className="sg-act">
          <button type="button" className="btn sg-go" onClick={send}>
            {step === 0 ? s.send : s.again}
          </button>
          <p className="sg-caption">{step === 0 ? s.caption : " "}</p>
        </div>
        <p className="sg-sr" role="status">{ready ? s.live : ""}</p>

        <div className="sg-foot">
          <p>{s.line}</p>
          <span className="sg-ways">{s.ways.join(" · ")}</span>
        </div>
      </div>
    </section>
  );
}
