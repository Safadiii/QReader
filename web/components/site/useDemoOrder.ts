"use client";

import { useEffect, useState } from "react";

export type DemoState = { num: number; shop: string; ready: boolean; seen: boolean } | "gone" | null;

/** Follows a demo order on the server. `markSeen` is for the real phone page. */
export function useDemoOrder(id: string | null, opts: { markSeen?: boolean; every?: number } = {}) {
  const [state, setState] = useState<DemoState>(null);
  const { markSeen = false, every = 1200 } = opts;
  useEffect(() => {
    if (!id) {
      setState(null);
      return;
    }
    let stop = false;
    let first = true;
    const tick = async () => {
      try {
        const r = await fetch(`/api/demo/${id}${markSeen && first ? "?seen=1" : ""}`, { cache: "no-store" });
        first = false;
        if (stop) return;
        setState(r.ok ? await r.json() : "gone");
      } catch {
        /* offline for a moment: try again */
      }
    };
    void tick();
    const iv = setInterval(tick, every);
    return () => {
      stop = true;
      clearInterval(iv);
    };
  }, [id, markSeen, every]);
  return state;
}
