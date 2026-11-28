"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, MQ, ScrollTrigger, useGsap } from "@/lib/gsap";
import type { HomeCopy, Mode } from "./copy";
import { AloMini, CheckGlyph } from "./HeroDemo";

const useIso = typeof window !== "undefined" ? useLayoutEffect : useEffect;
const reduced = () => !!window.matchMedia?.(MQ.reduce).matches;

/** Sample orders for the illustration. Not connected to any real order. */
type Slip = { lane: Mode; num: string; item: (d: HomeCopy["demo"]) => string; detail: (d: HomeCopy["demo"]) => string; time: string };
const MAIN: Slip[] = [
  { lane: "scan", num: "07", item: (d) => d.items[2], detail: (d) => d.where.scan, time: "08:42" },
  { lane: "car", num: "12", item: (d) => d.items[0], detail: (d) => d.where.car, time: "08:44" },
  { lane: "table", num: "15", item: (d) => d.items[1], detail: (d) => d.where.table, time: "08:45" },
];
const BACK = ["04", "09", "11"];

/** Where each receipt starts its fall (sideways drift in px, tilt in degrees): varied, never random. */
const DRIFT = [
  { x: -34, r: -11 },
  { x: 28, r: 9 },
  { x: -22, r: 13 },
];
const DRIFT_BACK = [
  { x: 26, r: 8 },
  { x: -30, r: -12 },
  { x: 20, r: -7 },
];

/**
 * The closing scene: long receipts fall onto a café pickup rail and settle into the three ways to
 * order. "Ring order #07" turns the counter slip ready, stamps it, and rings the guest.
 */
export function PickupRail({ t, rtl }: { t: HomeCopy; rtl: boolean }) {
  const r = t.rail;
  const d = t.demo;
  const sec = useRef<HTMLElement>(null);
  const arrival = useRef<gsap.core.Timeline | null>(null);
  const [ready, setReady] = useState(false);
  const firstReady = useRef(true);

  /* ---------------- arrival: built once per mount, played once when the rail is in view */
  useGsap(sec, () => {
    const mm = gsap.matchMedia();
    mm.add({ wide: MQ.wide, narrow: MQ.narrow }, (c) => {
      const wide = !!c.conditions?.wide;
      const tl = gsap.timeline({ paused: true });
      const fall = (el: Element, at: number, x: number, rot: number, back: boolean) => {
        const k = wide ? 1 : 0.45; // calmer drift and tilt on phones
        const sub = gsap.timeline();
        // the fall itself: paper speeds up a little, never a hard drop
        sub.fromTo(el, { yPercent: -125, y: -40, autoAlpha: back ? 0.55 : 1 }, { yPercent: 0, y: back ? 8 : 12, duration: back ? 1.1 : 1.0, ease: "power2.in" }, 0);
        // flutter: side-to-side drift and tilt easing out as it comes down
        gsap.set(el, { x: x * k, rotation: rot * k }); // starting pose before the first play
        sub.set(el, { x: x * k, rotation: rot * k }, 0); // and again on every replay
        sub.to(
          el,
          { keyframes: { x: [x * k, -x * 0.5 * k, x * 0.2 * k, 0], rotation: [rot * k, -rot * 0.55 * k, rot * 0.25 * k, rot * 0.08 * k] }, duration: back ? 1.1 : 1.0, ease: "sine.inOut" },
          0,
        );
        // a slight overshoot below the clip, then it hangs still
        sub.to(el, { y: 0, duration: 0.5, ease: "back.out(1.7)" });
        sub.to(el, { keyframes: { rotation: [rot * 0.08 * k, -1.4 * k, 0.6 * k, 0] }, duration: 0.7, ease: "sine.out" }, "<");
        tl.add(sub, at);
        if (!back) tl.fromTo(el.parentElement!.querySelector(".clip"), { scaleY: 1 }, { scaleY: 0.82, duration: 0.08, yoyo: true, repeat: 1, ease: "power1.inOut" }, at + 1.0);
      };
      const mains = gsap.utils.toArray<HTMLElement>(".rail-slip.main", sec.current);
      const backs = gsap.utils.toArray<HTMLElement>(".rail-slip.back", sec.current);
      mains.forEach((el, i) => fall(el, i * 0.32, DRIFT[i].x * (rtl ? -1 : 1), DRIFT[i].r, false));
      if (wide) backs.forEach((el, i) => fall(el, 0.16 + i * 0.32, DRIFT_BACK[i].x * (rtl ? -1 : 1), DRIFT_BACK[i].r, true));
      tl.from(".lane-label", { y: 10, autoAlpha: 0, duration: 0.4, stagger: 0.1, ease: "power2.out" }, 1.3);
      tl.from(".rail-alo", { y: 14, autoAlpha: 0, duration: 0.5, ease: "back.out(1.8)" }, 1.8);
      arrival.current = tl;

      let started = false;
      ScrollTrigger.create({ trigger: ".rail-stage", start: "top 72%", once: true, onEnter: () => ((started = true), tl.play()) });
      // pause the arrival while the rail is off screen; GSAP's ticker already rests in a hidden tab
      ScrollTrigger.create({
        trigger: ".rail-stage",
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => {
          if (!started) return;
          if (self.isActive) tl.resume();
          else tl.pause();
        },
      });
      return () => {
        arrival.current = null;
      };
    });
    return () => mm.revert();
  }, [rtl]);

  /* ---------------- the ready moment, one timeline when #07 is rung */
  useIso(() => {
    if (firstReady.current) {
      firstReady.current = false;
      return;
    }
    const el = sec.current;
    if (!el || reduced()) return;
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      if (!ready) {
        gsap.fromTo(q('.rail-slip[data-lane="scan"] .slip-paper'), { backgroundColor: "#f7f2e8" }, { backgroundColor: "#c5e2f0", duration: 0.35, ease: "power1.out", clearProps: "backgroundColor" });
        return;
      }
      const slip = q('.rail-slip[data-lane="scan"]');
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .to(slip, { y: -14, duration: 0.22, ease: "power2.out" })
        .fromTo(q('.rail-slip[data-lane="scan"] .slip-paper'), { backgroundColor: "#c5e2f0" }, { backgroundColor: "#f7f2e8", duration: 0.35, ease: "power1.inOut", clearProps: "backgroundColor" }, "<")
        .to(slip, { y: 0, duration: 0.5, ease: "back.out(2)" })
        .fromTo(q(".slip-state.on"), { scale: 0.7, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, ease: "back.out(2.2)" }, "<0.05")
        .fromTo(q(".slip-stamp"), { scale: 1.9, rotation: -22, autoAlpha: 0 }, { scale: 1, rotation: -8, autoAlpha: 1, duration: 0.32, ease: "power4.in" }, "-=0.2")
        .to(slip, { keyframes: { x: [0, -3, 3, -1, 0] }, duration: 0.22, ease: "none" })
        .fromTo(q(".rail-notif"), { x: rtl ? -36 : 36, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.45 }, "-=0.1")
        .fromTo(q(".rail-alo-body"), { y: 0, scale: 1 }, { y: -9, scale: 1.05, transformOrigin: "50% 100%", duration: 0.2, yoyo: true, repeat: 1, ease: "power2.out" }, "<0.05");
    }, el);
    return () => ctx.revert();
  }, [ready]);

  const ring = () => {
    arrival.current?.progress(1); // finish any arrival still running, so nothing competes
    setReady(true);
  };
  const replay = () => {
    setReady(false);
    if (reduced()) return;
    arrival.current?.restart();
  };

  return (
    <section className="rail-sec" id="rail" ref={sec} aria-labelledby="rail-h">
      <div className="wrap">
        <div className="rail-head">
          <div>
            <span className="eyebrow">{r.eyebrow}</span>
            <h2 id="rail-h">{r.h2}</h2>
            <p>{r.p[0]}<br />{r.p[1]}</p>
          </div>
          <div className="rail-ctrl">
            {ready ? (
              <button type="button" className="btn" onClick={() => setReady(false)}>{r.reset}</button>
            ) : (
              <button type="button" className="btn" onClick={ring}>{r.ring}</button>
            )}
            <button type="button" className="btn ghost" onClick={replay}>↺ {r.replay}</button>
          </div>
        </div>

        <div className="rail-stage">
          <span className="rail-bar" aria-hidden="true" />
          <ol className="lanes" aria-label={r.note}>
            {MAIN.map((s, i) => {
              const isReady = ready && s.lane === "scan";
              return (
                <li key={s.lane} className="lane">
                  <span className="clip" aria-hidden="true" />
                  <div className="rail-slip back" aria-hidden="true">
                    <div className="slip-paper">
                      <span className="slip-brand">alocup</span>
                      <b dir="ltr">#{BACK[i]}</b>
                      <span className="slip-line" />
                      <span className="slip-line short" />
                    </div>
                  </div>
                  <div className="rail-slip main" data-lane={s.lane} data-ready={isReady}>
                    <div className="slip-paper">
                      <span className="slip-brand">alocup · {r.slip}</span>
                      <b className="slip-num" dir="ltr">#{s.num}</b>
                      <span className="slip-item">{s.item(d)}</span>
                      <span className="slip-detail">{s.lane === "car" ? <span className="plate" dir="ltr">{s.detail(d)}</span> : s.detail(d)}</span>
                      <span className="slip-rule" />
                      <span className="slip-time" dir="ltr">{s.time}</span>
                      <span className="slip-status">
                        {isReady ? (
                          <span className="slip-state on"><CheckGlyph /> {d.ready}</span>
                        ) : (
                          <span className="slip-state">{d.preparing}</span>
                        )}
                      </span>
                      {/* reserved space: the stamp lands here, below the number, item and lane */}
                      <span className="slip-stamp-slot">
                        {s.lane === "scan" && (
                          <span className="slip-stamp" aria-hidden={!isReady}>
                            <b>{r.stamp[0]}</b>
                            <small>{r.stamp[1]}</small>
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                  <span className="lane-label">{d.modes[s.lane]}</span>
                </li>
              );
            })}
          </ol>

          <div className="rail-side">
            <div className="rail-notif" role="status" aria-hidden={!ready}>
              <span className="ic"><svg viewBox="0 0 32 32" aria-hidden="true"><use href="#alo-cup" /></svg></span>
              <span>
                <b>{r.notif[0]}</b>
                <small>{r.notif[1]}</small>
              </span>
            </div>
            <span className="rail-alo" aria-hidden="true">
              <span className="rail-alo-body">
                <AloMini frames={[ready ? "alert" : "wait"]} />
              </span>
            </span>
          </div>
        </div>
        <p className="rail-note">{r.note}</p>
      </div>
    </section>
  );
}
