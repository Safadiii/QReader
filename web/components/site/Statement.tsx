"use client";

import { Fragment } from "react";
import { useProgress } from "./hooks";
import { useSite } from "./LangContext";

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** A long sentence that fills with ink word by word as you scroll, over huge lines of text drifting sideways. */
export function Statement() {
  const { t } = useSite();
  const [ref, p] = useProgress<HTMLElement>();
  const words = t.statement.text.split(" ");
  const lit = p * 1.25 * words.length;
  return (
    <section className="mk-stmt" ref={ref} style={{ ["--p" as string]: p }}>
      <div className="mk-stmt-stick">
        <div className="mk-stmt-bg" aria-hidden>
          <p className="mk-stmt-row" data-dir="l">{t.statement.rows[0]} · {t.statement.rows[0]}</p>
          <p className="mk-stmt-row" data-dir="r">{t.statement.rows[1]} · {t.statement.rows[1]}</p>
        </div>
        <p className="mk-stmt-text">
          {words.map((w, i) => {
            const accent = w.includes("*");
            return (
              <Fragment key={i}>
                <span className="mk-stmt-w" data-accent={accent} style={{ opacity: 0.14 + 0.86 * clamp(lit - i) }}>{w.replace("*", "")}</span>{" "}
              </Fragment>
            );
          })}
        </p>
      </div>
    </section>
  );
}
