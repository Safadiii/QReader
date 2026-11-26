"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useEffect, type RefObject } from "react";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

const useIsoLayout = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Runs GSAP code scoped to `scope`. Everything it creates (tweens, timelines, ScrollTriggers, matchMedia)
 * is reverted when the component unmounts, so client-side navigation never leaves a trigger behind.
 */
export function useGsap(scope: RefObject<HTMLElement | null>, fn: (ctx: gsap.Context) => void, deps: unknown[] = []) {
  useIsoLayout(() => {
    if (!scope.current) return;
    const ctx = gsap.context(fn, scope.current);
    return () => ctx.revert();
  }, deps);
}

/** Media queries the site's motion is split on. `reduce` always wins: no movement, final state shown. */
export const MQ = {
  motion: "(prefers-reduced-motion: no-preference)",
  reduce: "(prefers-reduced-motion: reduce)",
  wide: "(min-width: 900px) and (prefers-reduced-motion: no-preference)",
  narrow: "(max-width: 899px) and (prefers-reduced-motion: no-preference)",
};

/**
 * Staggered fade-up for every `[data-rv]` inside `root`, batched as they scroll in.
 * Without JavaScript, or with reduced motion, everything simply stays visible.
 */
export function revealBatch(root: HTMLElement) {
  const els = Array.from(root.querySelectorAll<HTMLElement>("[data-rv]"));
  if (!els.length) return;
  const mm = gsap.matchMedia();
  mm.add(MQ.motion, () => {
    // hide only what is still below the fold, so nothing already on screen blinks out after hydration
    const below = els.filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.9);
    gsap.set(below, { opacity: 0, y: 24 });
    ScrollTrigger.batch(below, {
      start: "top 88%",
      once: true,
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.08, overwrite: true }),
    });
  });
  mm.add(MQ.reduce, () => {
    gsap.set(els, { opacity: 1, y: 0 });
  });
}
