"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LangSwitch, useSite } from "./LangContext";

export function Nav() {
  const { t } = useSite();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const [found, setFound] = useState<string[]>([]);
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setSolid(window.scrollY > 8);
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);

  // Scroll-spy: which section is on screen, for the nav and the side rail.
  useEffect(() => {
    const ids = ["how", "benefits", "try", "pricing", "faq"].filter((id) => document.getElementById(id));
    setFound(ids);
    if (!ids.length) return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-40% 0px -55% 0px" },
    );
    ids.forEach((id) => io.observe(document.getElementById(id)!));
    return () => io.disconnect();
  }, []);

  const n = t.home.nav;
  const links: [string, string][] = [
    ["/#how", n.how],
    ["/#benefits", n.benefits],
    ["/#try", n.try],
    ["/#pricing", n.pricing],
    ["/#faq", n.faq],
  ];

  const rail: [string, string][] = [["how", n.how], ["benefits", n.benefits], ["try", n.try], ["pricing", n.pricing], ["faq", n.faq]];
  return (
    <>
    <header className="mk-nav" data-solid={solid || open}>
      <div className="mk-nav-in">
        <Link href="/" className="mk-logo" aria-label="QReader">
          <span className="mk-logo-tile" aria-hidden />QReader
        </Link>
        <nav className="mk-nav-links" data-open={open} aria-label="Main">
          {links.map(([href, label]) => (
            <Link key={href} href={href} data-on={active !== "" && href.endsWith(`#${active}`)} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
          <Link href="/login" className="mk-nav-signin" onClick={() => setOpen(false)}>
            {t.nav.signin}
          </Link>
        </nav>
        <LangSwitch />
        <Link href="/signup?plan=free&next=/dashboard" className="mk-pill mk-pill-sm mk-nav-cta">
          {t.home.hero.primary}
        </Link>
        <button className="mk-burger" aria-label={t.nav.menu} aria-expanded={open} data-open={open} onClick={() => setOpen((o) => !o)}>
          <i />
          <i />
        </button>
      </div>
      <span className="mk-progress" ref={bar} aria-hidden />
    </header>
    {found.length > 0 && (
      <nav className="mk-rail" aria-label="Sections">
        {rail.filter(([id]) => found.includes(id)).map(([id, label]) => (
          <a key={id} href={`#${id}`} data-on={active === id}><span>{label}</span><i aria-hidden /></a>
        ))}
      </nav>
    )}
    </>
  );
}
