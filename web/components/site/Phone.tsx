"use client";

import type { ReactNode } from "react";
import { useSite } from "./LangContext";

/** A phone frame (CSS only). */
export function Phone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`mk-phone ${className}`}>
      <div className="mk-phone-island" />
      <div className="mk-phone-screen">{children}</div>
      <i className="mk-phone-gloss" aria-hidden />
    </div>
  );
}

export function PagerScreen({
  shop,
  num,
  state,
  full = false,
}: {
  shop: string;
  num: string | number;
  state: "preparing" | "ready";
  full?: boolean;
}) {
  const { t } = useSite();
  const ready = state === "ready";
  return (
    <div className="mk-pg" data-state={state} data-full={full}>
      <i className="mk-pg-wave" aria-hidden />
      <div className="mk-pg-top">
        <span className="mk-pg-dot" />
        {shop}
      </div>
      <div className="mk-pg-label">{ready ? t.pager.ready : t.pager.preparing}</div>
      <div className="mk-pg-num">{num}</div>
      <div className="mk-pg-bar" aria-hidden>
        <i />
      </div>
      <div className="mk-pg-note">{ready ? t.pager.readyNote : t.pager.waitNote}</div>
    </div>
  );
}

/** Number plate (CSS only), for the car-ordering card. */
export function MiniPlate({ text = "34 ABC 123", large = false }: { text?: string; large?: boolean }) {
  return (
    <div className={`mk-plate${large ? " mk-plate-lg" : ""}`} aria-label={text}>
      <span className="mk-plate-eu">
        <b>★</b>TR
      </span>
      <span className="mk-plate-txt">{text}</span>
    </div>
  );
}
