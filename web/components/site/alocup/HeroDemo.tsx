"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { gsap, MQ } from "@/lib/gsap";
import type { HomeCopy, Mode } from "./copy";

export type Pose = "walk" | "wait" | "collect" | "alert" | "check" | "wave";
/** Per-pose horizontal shift (fraction of image width) so Alo's head stays put between drawings. */
export const OFF: Record<Pose, number> = { walk: 0, wait: 0.082, collect: 0.113, alert: 0.125, check: 0.012, wave: 0.157 };
export const POSES: Pose[] = ["walk", "wait", "collect", "alert", "check", "wave"];
export const poseSrc = (n: Pose) => `/alocup/alo-${n}.png`;

const useIso = typeof window !== "undefined" ? useLayoutEffect : useEffect;
const reduced = () => typeof window !== "undefined" && !!window.matchMedia?.(MQ.reduce).matches;

/**
 * Alo holding one pose (or cycling slowly through a few). All six drawings stay loaded, so a
 * change of pose is a short cross-fade with his head kept in place, never a jump.
 */
export function AloMini({ frames, every = 1600, className = "" }: { frames: Pose[]; every?: number; className?: string }) {
  const [i, setI] = useState(0);
  const key = frames.join(",");
  useEffect(() => {
    if (reduced() || frames.length < 2) return;
    const id = setInterval(() => setI((n) => n + 1), every);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key stands for frames
  }, [key, every]);
  const pose = frames[i % frames.length];
  return (
    <span className={`alo-mini ${className}`} aria-hidden="true">
      {POSES.map((n) => (
        // eslint-disable-next-line @next/next/no-img-element -- flipbook frames swapped by class
        <img key={n} src={poseSrc(n)} alt="" className={n === pose ? "on" : ""} style={{ transform: `translateX(${-OFF[n] * 100}%)` }} />
      ))}
    </span>
  );
}

/**
 * Two of Alo's poses stacked, for a scripted change: `from` is hidden and `to` is shown by default
 * (the finished state, which is what reduced motion and no-JS see). A timeline cross-fades them.
 */
export function AloSwap({ from, to, className = "" }: { from: Pose; to: Pose; className?: string }) {
  return (
    <span className={`alo-mini alo-swap ${className}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- static pose art */}
      <img src={poseSrc(from)} alt="" className="p-from" style={{ transform: `translateX(${-OFF[from] * 100}%)` }} />
      {/* eslint-disable-next-line @next/next/no-img-element -- static pose art */}
      <img src={poseSrc(to)} alt="" className="p-to" style={{ transform: `translateX(${-OFF[to] * 100}%)` }} />
    </span>
  );
}

/** A pill that slides under the pressed button of a segmented control. */
export function useSlider(group: RefObject<HTMLElement | null>, active: string) {
  const first = useRef(true);
  useIso(() => {
    const el = group.current;
    if (!el) return;
    const pill = el.querySelector<HTMLElement>(":scope > .pill");
    const place = (animate: boolean) => {
      const on = el.querySelector<HTMLElement>(':scope > button[aria-pressed="true"]');
      if (!pill || !on) return;
      const to = { x: on.offsetLeft, width: on.offsetWidth, height: on.offsetHeight, y: on.offsetTop };
      if (animate && !reduced()) gsap.to(pill, { ...to, duration: 0.35, ease: "power3.out", overwrite: true });
      else gsap.set(pill, to);
    };
    place(!first.current);
    first.current = false;
    el.classList.add("pill-ready");
    const ro = new ResizeObserver(() => place(false));
    ro.observe(el);
    return () => ro.disconnect();
  }, [active]);
}

type Phase = "prep" | "ready" | "coming" | "stamp";
const MODES: Mode[] = ["scan", "car", "table"];
const ALO: Record<Phase, Pose> = { prep: "wait", ready: "alert", coming: "check", stamp: "collect" };
/** Automatic demo pacing (ms): a readable pause on each step, then a long rest before it plays again. */
const AUTO = { start: 1700, ready: 2900, rest: 14000 };

/**
 * The hero demo: the barista's screen beside the guest's phone.
 * Story: preparing → staff press Ready → phone rings → Alo notices → guest answers → stamp lands.
 * It plays itself once the demo is in view; the moment a visitor touches it, they drive.
 */
export function HeroDemo({ t }: { t: HomeCopy }) {
  const d = t.demo;
  const [mode, setMode] = useState<Mode>("scan");
  const [phase, setPhase] = useState<Phase>("prep");
  const [manual, setManual] = useState(false);
  const [active, setActive] = useState(false); // in view and the tab is visible
  const root = useRef<HTMLDivElement>(null);
  const modes = useRef<HTMLDivElement>(null);
  const pressing = useRef(false);
  useSlider(modes, mode);

  /* Is the demo on screen, and is the tab visible? Nothing runs otherwise. */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let seen = false;
    const update = () => setActive(seen && document.visibilityState === "visible");
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.intersectionRatio >= 0.5;
        update();
      },
      { threshold: [0, 0.5, 1] },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  /* Barista presses Ready: a small press on the button, then the story moves on. */
  const pressReady = (byVisitor: boolean) => {
    if (pressing.current) return;
    if (byVisitor) setManual(true);
    const go = root.current?.querySelector<HTMLElement>(".go");
    if (!go || reduced()) return setPhase("ready");
    pressing.current = true;
    gsap
      .timeline({ onComplete: () => ((pressing.current = false), setPhase("ready")) })
      .to(go, { scale: 0.92, duration: 0.09, ease: "power2.in" })
      .to(go, { scale: 1, duration: 0.14, ease: "power2.out" });
  };
  const answer = (byVisitor: boolean) => {
    if (byVisitor) setManual(true);
    setPhase("coming");
  };

  /* The automatic demonstration, only while visible and only until the visitor takes over. */
  useEffect(() => {
    if (manual || !active || reduced()) return;
    let id: ReturnType<typeof setTimeout> | undefined;
    if (phase === "prep") id = setTimeout(() => pressReady(false), AUTO.start);
    if (phase === "ready") id = setTimeout(() => answer(false), AUTO.ready);
    if (phase === "stamp") id = setTimeout(() => setPhase("prep"), AUTO.rest);
    return () => clearTimeout(id);
  }, [phase, manual, active]);

  /* After the guest answers, the stamp follows: it is the result of that tap. */
  useEffect(() => {
    if (phase !== "coming") return;
    const id = setTimeout(() => setPhase("stamp"), 1400);
    return () => clearTimeout(id);
  }, [phase]);

  /* Motion for each step. Every step's tweens live in their own context and are cleaned up on change. */
  useIso(() => {
    const el = root.current;
    if (!el || reduced()) return;
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      const alo = q(".ph-alo-body");
      if (phase === "prep") {
        // waiting: a slow breath, paused while the demo is off screen
        const breath = gsap.to(alo, { scaleY: 1.025, scaleX: 0.992, y: -1, transformOrigin: "50% 100%", duration: 1.7, ease: "sine.inOut", yoyo: true, repeat: -1 });
        if (!active) breath.pause();
        gsap.from(q(".go"), { scale: 0.9, autoAlpha: 0, duration: 0.35, ease: "back.out(2)" });
      }
      if (phase === "ready") {
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .fromTo(q(".order-glow"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 })
          .fromTo(q(".order .state"), { scale: 0.7, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.4, ease: "back.out(2.2)" }, "<")
          .fromTo(q(".ph-notif"), { yPercent: -140, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.45 }, "<0.1")
          .to(q(".phone"), { keyframes: { x: [0, -4, 4, -3, 3, -1, 0], rotation: [0, -1.2, 1.2, -0.8, 0.8, 0, 0] }, duration: 0.5, ease: "none" }, "<0.15")
          .fromTo(alo, { y: 0, scale: 1 }, { y: -7, scale: 1.05, transformOrigin: "50% 100%", duration: 0.18, ease: "power2.out", yoyo: true, repeat: 1 }, "<0.05")
          .fromTo(q(".ph-title"), { scale: 0.88 }, { scale: 1, duration: 0.4, ease: "back.out(2)" }, "<")
          .fromTo(q(".ph-btn"), { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35 }, "-=0.15")
          .to(q(".order-glow"), { autoAlpha: 0.45, duration: 0.8, ease: "sine.out" });
      }
      if (phase === "coming") {
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .fromTo(q(".ph-notif"), { yPercent: 0, autoAlpha: 1 }, { yPercent: -140, autoAlpha: 0, duration: 0.35, ease: "power2.in" })
          .fromTo(q(".ph-ok"), { scale: 0.8, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, ease: "back.out(2)" }, "<0.1")
          .fromTo(q(".order .state"), { scale: 0.85 }, { scale: 1, duration: 0.3, ease: "back.out(2)" }, "<")
          .fromTo(alo, { y: 0 }, { y: 3, duration: 0.16, yoyo: true, repeat: 1, ease: "sine.inOut" }, "<0.1");
      }
      if (phase === "stamp") {
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .fromTo(q(".ph-card"), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4 })
          .fromTo(q(".ph-card li[data-new='true']"), { scale: 1.9, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.45, ease: "back.out(3)" }, "-=0.1")
          .fromTo(alo, { y: 0, rotation: 0 }, { y: -4, rotation: -2, transformOrigin: "50% 100%", duration: 0.2, yoyo: true, repeat: 1, ease: "sine.inOut" }, "<");
      }
    }, el);
    return () => ctx.revert();
  }, [phase, active]);

  const pick = (m: Mode) => {
    setManual(true);
    setMode(m);
    setPhase("prep");
  };

  const status: Record<Phase, string> = { prep: d.preparing, ready: d.ready, coming: d.onWay, stamp: d.done };
  const where = mode === "car" ? <span className="plate" dir="ltr">{d.where.car}</span> : d.where[mode];
  const hint = phase === "prep" ? d.tapHint : phase === "ready" ? d.tapPhone : null;
  // Automatic steps are not announced; the visitor's own steps are.
  const live = manual ? "polite" : "off";

  return (
    <div className="demo intro" data-intro="demo" ref={root} role="group" aria-label={d.aria}>
      <div className="demo-head">
        <span className="tag">{d.tag}</span>
        <div className="modes has-pill" ref={modes} role="group" aria-label={d.tag}>
          <span className="pill" aria-hidden="true" />
          {MODES.map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => pick(m)}>
              {d.modes[m]}
            </button>
          ))}
        </div>
      </div>

      <div className="demo-body">
        {/* the barista's screen: one order in focus */}
        <div className="bar">
          <div className="bar-top">
            <span>{d.bar}</span>
            <span>{d.shop}</span>
          </div>
          <div className="order" data-phase={phase}>
            <span className="order-glow" aria-hidden="true" />
            <div className="order-meta">
              <span>{d.order}</span>
              <span>{where}</span>
            </div>
            <div className="order-num" dir="ltr">#07</div>
            <div className="order-item">{d.items[2]}</div>
            {phase === "prep" ? (
              <button type="button" className="go" onClick={() => pressReady(true)}>
                {d.readyBtn}
              </button>
            ) : (
              <span className="state">
                <CheckGlyph /> {status[phase]}
              </span>
            )}
          </div>
          <p className="queue">
            <span>{d.queue}</span>
            <span dir="ltr">#05 · {d.preparing}</span>
            <span dir="ltr">#06 · {d.ready}</span>
          </p>
        </div>

        {/* the guest's phone */}
        <div className="phone-col">
          <span className="phone-label">{d.phone}</span>
          <div className="phone" data-phase={phase}>
            <div className="phone-screen">
              <div className="ph-status" aria-hidden="true">
                <span>08:42</span>
                <span className="ph-island" />
                <span>5G</span>
              </div>

              <div className="ph-notif" aria-hidden={phase !== "ready"}>
                <span className="ic"><svg viewBox="0 0 32 32"><use href="#alo-cup" /></svg></span>
                <span>
                  <b>alocup · {d.now}</b>
                  {d.phNotif}
                </span>
              </div>

              <div className="ph-slip">
                <div className="ph-shop">{d.shop}</div>
                <div className="ph-meta">
                  <span>{d.order}</span>
                  <span dir="ltr">{mode === "car" ? d.where.car : d.where[mode]}</span>
                </div>
                <div className="ph-num" dir="ltr">07</div>
                <span className="ph-alo intro" data-intro="alo">
                  <span className="ph-alo-body">
                    <AloMini frames={[ALO[phase]]} />
                  </span>
                </span>
                <div className="ph-title" data-ok={phase !== "prep"} aria-live={live}>
                  {phase === "prep" ? d.phPrep : d.phReady}
                </div>
                <div className="ph-sub">{phase === "prep" ? d.phPrepSub : d.phReadySub[mode]}</div>
              </div>

              <div className="ph-act">
                {phase === "prep" && <span className="ph-wait"><BellGlyph /> {d.ringer}</span>}
                {phase === "ready" && (
                  <button type="button" className="ph-btn" onClick={() => answer(true)}>
                    {d.phBtn[mode]}
                  </button>
                )}
                {phase === "coming" && <span className="ph-ok"><CheckGlyph /> {d.phOnWay}</span>}
                {phase === "stamp" && (
                  <div className="ph-card">
                    <div className="ph-card-top">
                      <b>{d.phStamp}</b>
                      <span>{d.phStampOf}</span>
                    </div>
                    <ol aria-hidden="true">
                      {Array.from({ length: 10 }, (_, k) => (
                        <li key={k} data-on={k < 8} data-new={k === 7} data-free={k === 9} />
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="demo-foot">
        <span className="hint" aria-live={live}>{hint}</span>
        {(phase !== "prep" || manual) && (
          <button
            type="button"
            className="replay"
            onClick={() => {
              setManual(true);
              setPhase("prep");
            }}
          >
            <span aria-hidden="true">↺</span> {d.replay}
          </button>
        )}
      </div>
    </div>
  );
}

function BellGlyph() {
  return (
    <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </svg>
  );
}

export function CheckGlyph() {
  return (
    <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
