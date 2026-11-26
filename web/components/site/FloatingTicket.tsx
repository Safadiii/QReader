"use client";

import { useEffect, useRef, useState } from "react";
import { useSite } from "./LangContext";

const SECTIONS = [".film", "#how", "#features", "#try", "#pricing", ".mk-final"];

/**
 * A printed order slip that drifts down the page with you. It sways with scroll speed, bobs along the margin,
 * and prints a new message (with a stamp) whenever you reach the next section.
 */
export function FloatingTicket() {
  const { t } = useSite();
  const box = useRef<HTMLElement>(null);
  const [idx, setIdx] = useState(0);
  const lines = t.ticket.lines;

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = window.scrollY;
    let vel = 0;
    let rot = 0;
    let cur = 0;
    const tick = () => {
      const sy = window.scrollY;
      vel += (sy - last - vel) * 0.14; // smoothed scroll speed
      last = sy;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = sy / max;
      const target = Math.max(-16, Math.min(16, vel * 0.55));
      rot += (target - rot) * 0.2;
      const el = box.current;
      if (el && !reduce) {
        el.style.setProperty("--tx", `${Math.sin(p * Math.PI * 9) * 10}px`);
        el.style.setProperty("--ty", `${Math.sin(p * Math.PI * 5) * 9 - vel * 0.8}px`);
        el.style.setProperty("--rot", `${-4 + rot}deg`);
      }
      const scene = document.querySelector(".film")?.getBoundingClientRect();
      const away = !!scene && scene.top < window.innerHeight * 0.6 && scene.bottom > window.innerHeight * 0.4;
      if (el && el.dataset.away !== String(away)) el.dataset.away = String(away);
      // which section are we in?
      let n = 0;
      SECTIONS.forEach((q, i) => {
        const s = document.querySelector(q);
        if (s && s.getBoundingClientRect().top < window.innerHeight * 0.55) n = i;
      });
      if (n !== cur) {
        cur = n;
        setIdx(n);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const line = lines[Math.min(idx, lines.length - 1)];
  return (
    <aside className="mk-fticket" ref={box} data-away="true" aria-hidden>
      <div className="mk-ft-in mk-tear2" key={idx}>
        <small>QReader · {t.ticket.shop}</small>
        <b>№ {1041 + idx}</b>
        <p>{line.t}</p>
        <span className="mk-ft-bar" />
        <i className="mk-ft-stamp">{line.stamp}</i>
      </div>
    </aside>
  );
}
