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
