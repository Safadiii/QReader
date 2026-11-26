"use client";

import type { ReactNode } from "react";
import { Reveal } from "./hooks";
import { useSite } from "./LangContext";
import { MiniPlate } from "./Phone";

const STAMPS = Array.from({ length: 10 }, (_, i) => i);

/** A fine-ruled grid: one capability per cell, each with a small drawing of itself. */
export function Features() {
  const { t } = useSite();
  const f = t.features;
  const cells: [[string, string, string], ReactNode][] = [
    [f.pager, <div key="v" className="mk-ring" aria-hidden><i /><i /><i /></div>],
    [f.menu, <div key="v" className="mk-v-menu" aria-hidden><span /><span /><span /></div>],
    [f.car, <MiniPlate key="v" />],
    [f.tables, <div key="v" className="mk-v-tables" aria-hidden>{[1, 2, 3, 4, 5, 6].map((n) => <span key={n}>{n}</span>)}</div>],
    [f.loyalty, <div key="v" className="mk-stamps" aria-hidden>{STAMPS.map((i) => <i key={i} data-on={i < 7} />)}</div>],
    [f.analytics, <div key="v" className="mk-bars" aria-hidden>{[30, 55, 40, 80, 100, 65, 45].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>],
    [f.screens, <div key="v" className="mk-v-tv" aria-hidden><b>1042</b><b>1043</b></div>],
    [f.brand, <div key="v" className="mk-v-brand" aria-hidden><i /><i /><i /><i /></div>],
  ];
  return (
    <section className="mk-sec" id="features">
      <div className="mk-wrap">
        <Reveal className="mk-head">
          <p className="mk-label">{f.eyebrow}</p>
          <h2 className="mk-h2">{f.h2}</h2>
        </Reveal>
        <ul className="mk-fgrid">
          {cells.map(([k, v], i) => (
            <Reveal as="li" className="mk-cell" key={k[0]} delay={(i % 4) * 50}>
              <small>{k[0]}</small>
              <div className="mk-cell-v">{v}</div>
              <h3>{k[1]}</h3>
              <p>{k[2]}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
