"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ScrollTrigger, revealBatch, useGsap } from "@/lib/gsap";

/**
 * Wraps the home page's <main>. Runs after the sections' own GSAP setup (children's effects run first),
 * so the pinned story's spacing is in place before the reveal triggers are measured.
 */
export function HomeMotion({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useGsap(ref, () => {
    if (ref.current) revealBatch(ref.current);
  });
  useEffect(() => {
    // web fonts and the hero photo change heights after first paint; re-measure the triggers once they land
    let off = false;
    const refresh = () => { if (!off) ScrollTrigger.refresh(); };
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh, { once: true });
    return () => { off = true; window.removeEventListener("load", refresh); };
  }, []);
  return <main ref={ref}>{children}</main>;
}
