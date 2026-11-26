"use client";

import { useEffect, useRef, useState } from "react";

const W = 390;

/** Shows a page at real phone size inside the CSS phone, scaled to fit. */
export function PhoneFrame({ src, title }: { src: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 0.7, h: 800 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const scale = el.clientWidth / W;
      setFit({ scale, h: el.clientHeight / scale });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="mk-frame" ref={box}>
      <iframe
        src={src}
        title={title}
        style={{ width: W, height: fit.h, transform: `scale(${fit.scale})` }}
      />
    </div>
  );
}
